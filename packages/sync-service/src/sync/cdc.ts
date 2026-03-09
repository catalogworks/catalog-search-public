import { addOrUpdateDocuments, deleteDocuments } from "../search/meilisearch";
import { logError, logger } from "../utils/logger";

import { tableConfigs } from "../config/tables";
import { runSchemaInspection } from "../db/inspector";
import {
  debugTableQueries,
  getAllRecordsFromTable,
  getRecordWithRelationships,
  inspectJunctionTables,
  listenForChanges,
} from "../db/postgres";
import { handleCascadingUpdates } from "../utils/cascadingUpdates";
import { computeTagMetrics } from "../utils/computeTagMetrics";
import {
  addTimestampFields,
  addTimestampFieldsToRecords,
} from "../utils/timestampConverter";

/**
 * Initial sync of all tables from source database to Meilisearch
 * This is a one-time operation to populate the search index that occurs on startup
 */
export const initialSync = async () => {
  logger.info("Starting initial sync of all tables");

  try {
    // run schema inspection
    await runSchemaInspection();
  } catch (error) {
    logError("Error running schema inspection", error);
  }

  for (const tableConfig of tableConfigs) {
    try {
      logger.info(`Syncing table ${tableConfig.tableName}`);

      // debug
      await debugTableQueries(tableConfig);
      await inspectJunctionTables(tableConfig);

      // Log the fields being indexed
      logger.info(
        `Fields to index for ${tableConfig.tableName}:`,
        tableConfig.fieldsToIndex,
      );

      // get all records
      try {
        const records = await getAllRecordsFromTable(tableConfig);
        logger.info(
          `Found ${records.length} records in ${tableConfig.tableName}`,
        );

        if (records.length > 0) {
          // Log a sample record for debugging (exclude large data)
          const sampleRecord = { ...records[0] };
          // Remove any large properties for logging
          const keys = Object.keys(sampleRecord);
          for (const key of keys) {
            if (
              typeof sampleRecord[key] === "object" &&
              sampleRecord[key] !== null
            ) {
              sampleRecord[key] =
                `[Object with ${Object.keys(sampleRecord[key]).length} keys]`;
            }
          }
          logger.info(
            `Sample record from ${tableConfig.tableName}:`,
            sampleRecord,
          );
        }

        if (tableConfig.tableName === "tags") {
          for (const record of records) {
            // compute metric counts for release and track arrays by chain_id/env
            const metrics = computeTagMetrics(record);
            Object.assign(record, metrics);
          }
          logger.info(
            `Added computed metrics for ${records.length} records in ${tableConfig.tableName}`,
          );
        }

        // Add timestamp fields for tables that have date fields
        if (
          tableConfig.tableName === "releases" ||
          tableConfig.tableName === "tracks"
        ) {
          const recordsWithTimestamps = addTimestampFieldsToRecords(records);
          // Replace the original records array with the one containing timestamps
          records.splice(0, records.length, ...recordsWithTimestamps);
          logger.info(
            `Added timestamp fields for ${records.length} records in ${tableConfig.tableName}`,
          );
        }

        // add the records to Meilisearch
        try {
          await addOrUpdateDocuments(tableConfig.indexName, records);
          logger.info(
            `Added/updated ${records.length} records to ${tableConfig.indexName}`,
          );
        } catch (indexError) {
          logError("Error adding documents to Meilisearch:", indexError);
          continue;
        }
      } catch (recordsError) {
        logError(
          `Error fetching records from ${tableConfig.tableName}:`,
          recordsError,
        );
        continue;
      }

      logger.info(`Synced table ${tableConfig.tableName}`);
    } catch (error) {
      logError(`Error syncing table ${tableConfig.tableName}`, error);
      console.error(error);
      // continue syncing other tables
    }
  }

  logger.info("Initial sync completed");
};

/**
 * Setup change data capture (CDC) for all tables
 * This function listens for changes in the source database and updates the search index accordingly
 */
export const setupCDC = async () => {
  await listenForChanges(async (payload, tableConfig) => {
    try {
      const data = typeof payload === "string" ? JSON.parse(payload) : payload;

      // handle change based on operation
      switch (data.operation) {
        case "INSERT":
        case "UPDATE":
          try {
            // get record ID from the notification
            const recordId = data.record[tableConfig.primaryKey];
            if (!recordId) {
              logger.error(
                `Missing primary key in ${data.operation} notification for ${tableConfig.tableName}`,
              );
              return;
            }

            logger.debug(
              `Fetching complete record with relationships for ${tableConfig.tableName} ID: ${recordId}`,
            );

            const completeRecord = await getRecordWithRelationships(
              tableConfig,
              recordId,
            );

            if (!completeRecord) {
              logger.warn(
                `Record not found for ${tableConfig.tableName} ID: ${recordId}. Possibly deleted after notification.`,
              );
              return;
            }

            if (tableConfig.tableName === "tags") {
              // compute metric counts for release and track arrays by chain_id/env
              const metrics = computeTagMetrics(completeRecord);
              Object.assign(completeRecord, metrics);
              logger.debug(
                `added/updated computed metrics for ${tableConfig.tableName} ID: ${recordId}`,
              );
            }

            // Add timestamp fields for tables that have date fields
            if (
              tableConfig.tableName === "releases" ||
              tableConfig.tableName === "tracks"
            ) {
              const recordWithTimestamps = addTimestampFields(completeRecord);
              Object.assign(completeRecord, recordWithTimestamps);
              logger.debug(
                `added/updated timestamp fields for ${tableConfig.tableName} ID: ${recordId}`,
              );
            }

            // add or update document in Meilisearch
            await addOrUpdateDocuments(tableConfig.indexName, [completeRecord]);
            logger.debug(
              `${data.operation} operation processed for ${tableConfig.tableName}`,
              {
                id: recordId,
              },
            );

            // Handle cascading updates for dependent records
            await handleCascadingUpdates(
              tableConfig.tableName,
              recordId,
              data.operation,
            );
          } catch (error) {
            logError(
              `Error processing ${data.operation} operation for ${tableConfig.tableName}:`,
              error,
            );
          }
          break;
        case "DELETE":
          try {
            const recordId = data.old_record[tableConfig.primaryKey];

            if (!recordId) {
              logger.error(
                `Missing primary key in DELETE notification for ${tableConfig.tableName}`,
              );
              return;
            }
            // delete document from Meilisearch
            await deleteDocuments(tableConfig.indexName, [recordId]);

            // Handle cascading updates for dependent records (they need to remove/update the deleted relation)
            await handleCascadingUpdates(
              tableConfig.tableName,
              recordId,
              data.operation,
            );

            logger.debug(
              `${data.operation} operation processed for ${tableConfig.tableName}`,
              {
                id: data.old_record[tableConfig.primaryKey],
              },
            );
          } catch (error) {
            logError(
              `Error processing ${data.operation} operation for ${tableConfig.tableName}:`,
              error,
            );
          }
          break;
        default:
          logger.warn(
            `Unsupported operation ${data.operation} for ${tableConfig.tableName}`,
          );
      }
    } catch (error) {
      logError(`Error processing change for ${tableConfig.tableName}`, error);
    }
  });
};
