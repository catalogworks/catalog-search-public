import type { Pool } from "pg";
import { cascadingUpdateConfig } from "../config/cascadingUpdates";
import { dbConfig } from "../config/db";
import { tableConfigs } from "../config/tables";
import {
  getAllRecordsFromTable,
  getGlobalPool,
  getRecordWithRelationships,
} from "../db/postgres";
import { addOrUpdateDocuments } from "../search/meilisearch";
import type { TableConfig } from "../types/config";
import { computeTagMetrics } from "./computeTagMetrics";
import { createDBPool } from "./createPool";
import { logError, logger } from "./logger";
import { addTimestampFields } from "./timestampConverter";

/**
 * configuration for dependent table relationships
 * this maps which tables need to be updated when a source table changes
 */
interface DependentRelationship {
  /** the dependent table that needs updating */
  dependentTable: string;
  /** the field name in the dependent table's config that references the source */
  relationFieldName: string;
  /** the database field that contains the foreign key reference */
  foreignKeyField?: string;
  /** whether this is a many-to-many relationship via junction table */
  isJunctionRelation?: boolean;
  /** the junction table name if applicable */
  junctionTable?: string;
  /** the field in junction table that references the dependent record */
  junctionDependentKey?: string;
  /** the field in junction table that references the source record */
  junctionSourceKey?: string;
}

/**
 * map of table dependencies - when a table changes, which other tables need updates
 */
const TABLE_DEPENDENCIES: Record<string, DependentRelationship[]> = {
  users: [
    // when users change, update tracks that have this user as artist
    {
      dependentTable: "tracks",
      relationFieldName: "artist",
      foreignKeyField: "artist_id",
    },
    // when users change, update releases that have this user as creator
    {
      dependentTable: "releases",
      relationFieldName: "creator",
      foreignKeyField: "creator_id",
    },
    // when users change, update tracks that have this user as collaborator
    {
      dependentTable: "tracks",
      relationFieldName: "collaborators",
      isJunctionRelation: true,
      junctionTable: "collaborators",
      junctionDependentKey: "track_id",
      junctionSourceKey: "collaborator_id",
    },
    // when users change, update releases that have this user as collaborator
    {
      dependentTable: "releases",
      relationFieldName: "collaborators",
      isJunctionRelation: true,
      junctionTable: "release_collaborators",
      junctionDependentKey: "release_id",
      junctionSourceKey: "collaborator_id",
    },
  ],
  tags: [
    {
      dependentTable: "tracks",
      relationFieldName: "tags",
      isJunctionRelation: true,
      junctionTable: "tracks_tags",
      junctionDependentKey: "track_id",
      junctionSourceKey: "tag_id",
    },
    {
      dependentTable: "releases",
      relationFieldName: "tags",
      isJunctionRelation: true,
      junctionTable: "release_tags",
      junctionDependentKey: "release_id",
      junctionSourceKey: "tag_id",
    },
  ],
};

/**
 * get the table configuration for a given table name
 */
function getTableConfig(tableName: string): TableConfig | undefined {
  return tableConfigs.find((config) => config.tableName === tableName);
}

/**
 * handle cascading updates when a record changes
 * this will find all dependent records and update them in Meilisearch
 *
 * @param sourceTableName - The table that changed
 * @param recordId - The ID of the record that changed
 * @param operation - The type of change (INSERT, UPDATE, DELETE)
 */
export const handleCascadingUpdates = async (
  sourceTableName: string,
  recordId: string | number,
  operation: "INSERT" | "UPDATE" | "DELETE",
) => {
  // check if cascading updates are globally disabled
  if (!cascadingUpdateConfig.enabled) {
    if (cascadingUpdateConfig.verbose) {
      logger.debug("Cascading updates are disabled globally");
    }
    return;
  }

  // check if cascading updates are disabled for this specific table
  if (cascadingUpdateConfig.disabledForTables.includes(sourceTableName)) {
    if (cascadingUpdateConfig.verbose) {
      logger.debug(
        `Cascading updates are disabled for table ${sourceTableName}`,
      );
    }
    return;
  }

  const dependencies = TABLE_DEPENDENCIES[sourceTableName];

  if (!dependencies || dependencies.length === 0) {
    if (cascadingUpdateConfig.verbose) {
      logger.debug(`No dependencies found for table ${sourceTableName}`);
    }
    return;
  }

  if (cascadingUpdateConfig.verbose) {
    logger.info(
      `Handling cascading updates for ${sourceTableName} ID: ${recordId}, operation: ${operation}`,
    );
  }

  for (const dependency of dependencies) {
    try {
      const dependentTableConfig = getTableConfig(dependency.dependentTable);
      if (!dependentTableConfig) {
        logger.warn(
          `Table config not found for dependent table: ${dependency.dependentTable}`,
        );
        continue;
      }

      // get IDs of dependent records that need updating
      const dependentRecordIds = await getDependentRecordIds(
        recordId,
        dependency,
        operation,
        getGlobalPool(), // use global pool for efficiency
      );

      if (dependentRecordIds.length === 0) {
        if (cascadingUpdateConfig.verbose) {
          logger.debug(
            `No dependent records found in ${dependency.dependentTable} for ${sourceTableName} ID: ${recordId}`,
          );
        }
        continue;
      }

      // safety check: limit the number of dependent records to process
      if (
        dependentRecordIds.length > cascadingUpdateConfig.maxDependentRecords
      ) {
        logger.warn(
          `Too many dependent records (${dependentRecordIds.length}) in ${dependency.dependentTable} for ${sourceTableName} ID: ${recordId}. Limiting to ${cascadingUpdateConfig.maxDependentRecords}.`,
        );
        dependentRecordIds.splice(cascadingUpdateConfig.maxDependentRecords);
      }

      if (cascadingUpdateConfig.verbose) {
        logger.info(
          `Found ${dependentRecordIds.length} dependent records in ${dependency.dependentTable} to update`,
        );
      }

      // for DELETE operations, we still need to update the dependent records
      // (they will just have empty/null values for the deleted relation)
      const dependentRecords = [];

      // process in batches to avoid overwhelming the database
      for (
        let i = 0;
        i < dependentRecordIds.length;
        i += cascadingUpdateConfig.batchSize
      ) {
        const batch = dependentRecordIds.slice(
          i,
          i + cascadingUpdateConfig.batchSize,
        );

        for (const dependentRecordId of batch) {
          try {
            const completeRecord = await getRecordWithRelationships(
              dependentTableConfig,
              dependentRecordId,
            );

            if (!completeRecord) {
              logger.warn(
                `Dependent record not found: ${dependency.dependentTable} ID: ${dependentRecordId}`,
              );
              continue;
            }

            // apply table-specific transformations
            let processedRecord = completeRecord;

            if (dependentTableConfig.tableName === "tags") {
              const metrics = computeTagMetrics(completeRecord);
              processedRecord = { ...completeRecord, ...metrics };
            }

            if (
              dependentTableConfig.tableName === "releases" ||
              dependentTableConfig.tableName === "tracks"
            ) {
              processedRecord = addTimestampFields(processedRecord);
            }

            dependentRecords.push(processedRecord);
          } catch (error) {
            logError(
              `Error fetching dependent record ${dependency.dependentTable} ID: ${dependentRecordId}`,
              error,
            );
          }
        }

        // add delay between batches to prevent overwhelming the system
        if (
          i + cascadingUpdateConfig.batchSize < dependentRecordIds.length &&
          cascadingUpdateConfig.batchDelayMs > 0
        ) {
          await new Promise((resolve) =>
            setTimeout(resolve, cascadingUpdateConfig.batchDelayMs),
          );
        }
      }

      if (dependentRecords.length > 0) {
        // update documents in Meilisearch
        await addOrUpdateDocuments(
          dependentTableConfig.indexName,
          dependentRecords,
        );
        if (cascadingUpdateConfig.verbose) {
          logger.info(
            `Updated ${dependentRecords.length} dependent records in ${dependency.dependentTable} index`,
          );
        }
      }
    } catch (error) {
      logError(
        `Error handling cascading update for dependency ${dependency.dependentTable}`,
        error,
      );
    }
  }
};

/**
 * get IDs of records in the dependent table that need updating
 *
 * @param sourceRecordId - ID of the changed record
 * @param dependency - The dependency configuration
 * @param operation - The type of operation
 * @param pool - Database pool to use (optional, will create new one if not provided)
 * @returns Array of dependent record IDs
 */
async function getDependentRecordIds(
  sourceRecordId: string | number,
  dependency: DependentRelationship,
  operation: "INSERT" | "UPDATE" | "DELETE",
  pool?: Pool,
): Promise<(string | number)[]> {
  const dbPool = pool || createDBPool();
  const shouldClosePool = !pool; // only close if the pool was created here

  try {
    let query: string;
    let params: (string | number)[];

    if (dependency.isJunctionRelation && dependency.junctionTable) {
      // many-to-many relationship via junction table
      query = `
        SELECT DISTINCT "${dependency.junctionDependentKey}" as record_id
        FROM ${dbConfig.schema || "public"}."${dependency.junctionTable}"
        WHERE "${dependency.junctionSourceKey}" = $1
      `;
      params = [sourceRecordId];
    } else if (dependency.foreignKeyField) {
      // direct foreign key relationship
      query = `
        SELECT "${(getTableConfig(dependency.dependentTable))?.primaryKey || "id"}" as record_id
        FROM ${dbConfig.schema || "public"}."${dependency.dependentTable}"
        WHERE "${dependency.foreignKeyField}" = $1
      `;
      params = [sourceRecordId];
    } else {
      logger.warn(
        `Invalid dependency configuration for ${dependency.dependentTable}`,
      );
      return [];
    }

    const result = await dbPool.query(query, params);
    const recordIds = result.rows.map(
      (row: { record_id: string | number }) => row.record_id,
    );

    logger.debug(
      `Found ${recordIds.length} dependent records for ${dependency.dependentTable}`,
    );
    return recordIds;
  } catch (error) {
    logError(
      `Error getting dependent record IDs for ${dependency.dependentTable}`,
      error,
    );
    return [];
  } finally {
    if (shouldClosePool && dbPool) {
      await dbPool.end();
    }
  }
}

/**
 * force sync all dependent records for a given source table
 * useful for fixing any existing inconsistencies
 *
 * @param sourceTableName - The source table to sync dependents for
 */
export const syncAllDependentRecords = async (sourceTableName: string) => {
  const dependencies = TABLE_DEPENDENCIES[sourceTableName];

  if (!dependencies || dependencies.length === 0) {
    logger.info(`No dependencies found for table ${sourceTableName}`);
    return;
  }

  logger.info(
    `Starting full sync of all dependent records for ${sourceTableName}`,
  );

  for (const dependency of dependencies) {
    try {
      const dependentTableConfig = getTableConfig(dependency.dependentTable);
      if (!dependentTableConfig) {
        logger.warn(
          `Table config not found for dependent table: ${dependency.dependentTable}`,
        );
        continue;
      }

      logger.info(`Syncing all records in ${dependency.dependentTable}`);

      // get all records from the dependent table and re-sync them
      const records = await getAllRecordsFromTable(dependentTableConfig);

      if (records.length === 0) {
        logger.info(`No records found in ${dependency.dependentTable}`);
        continue;
      }

      // apply table-specific transformations
      const processedRecords = records.map((record) => {
        let processedRecord = record;

        if (dependentTableConfig.tableName === "tags") {
          const metrics = computeTagMetrics(record);
          processedRecord = { ...record, ...metrics };
        }

        if (
          dependentTableConfig.tableName === "releases" ||
          dependentTableConfig.tableName === "tracks"
        ) {
          processedRecord = addTimestampFields(processedRecord);
        }

        return processedRecord;
      });

      await addOrUpdateDocuments(
        dependentTableConfig.indexName,
        processedRecords,
      );
      logger.info(
        `Synced ${processedRecords.length} records in ${dependency.dependentTable}`,
      );
    } catch (error) {
      logError(
        `Error syncing dependent table ${dependency.dependentTable}`,
        error,
      );
    }
  }

  logger.info(
    `Completed full sync of dependent records for ${sourceTableName}`,
  );
};
