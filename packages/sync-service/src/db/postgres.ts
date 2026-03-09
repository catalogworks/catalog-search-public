import { Pool, type PoolClient } from "pg";
import createPostgresSubscriber from "pg-listen";

import { dbConfig } from "../config/db";
import { tableConfigs } from "../config/tables";
import type { TableConfig } from "../types/config";
import { createDBPool, createPGSubscriber } from "../utils/createPool";
import { logError, logger } from "../utils/logger";

const pool = createDBPool();

const subscriber = createPGSubscriber();

/**
 * Get the global database pool instance
 */
export const getGlobalPool = () => pool;

/**
 * Validate that the notification channels are set up correctly for each table
 */
const validateNotificationChannels = async () => {
  const client = await pool.connect();

  try {
    // check if trigger function exists
    const { rows } = await client.query(/* sql */ `
                SELECT 1 FROM pg_proc
                WHERE proname = 'notify_table_changes'
            `);

    if (rows.length === 0) {
      logger.warn("Notification function for tables does not exist");
    } else {
      logger.info("Validated Notification function for tables");
      // check if the trigger exists for each table
      for (const table of tableConfigs) {
        const triggerCheck = await client.query(/* sql */ `
                  SELECT 1 FROM pg_trigger 
                  WHERE tgname IN ('${table.tableName}_insert_trigger', '${table.tableName}_update_trigger', '${table.tableName}_delete_trigger')
                `);

        if (triggerCheck.rows.length === 0) {
          logger.warn(
            `No triggers found for table ${table.tableName}. Make sure they are set up in your Hasura migrations.`,
          );
        } else {
          logger.info(`Validated triggers for table: ${table.tableName}`);
        }
      }
    }
  } catch (error) {
    logError("Error validating notification channels", error);
  } finally {
    client.release();
  }
};

export const initDatabase = async () => {
  try {
    // connection test
    await pool.query("SELECT NOW()");
    logger.info("Connected to the origin postgres database");

    // validate that channels we need exist
    await validateNotificationChannels();

    return pool;
  } catch (error) {
    logError("Error connecting to the origin postgres database", error);
    console.error(error);
    throw error;
  }
};

/**
 * Get all records from a table with proper relationship handling
 * Fixed for type casting and proper column references
 */
export const getAllRecordsFromTable = async (tableConfig: TableConfig) => {
  const pool = createDBPool();

  try {
    // Simple case: no relationships
    if (
      !tableConfig.relationalFields ||
      tableConfig.relationalFields.length === 0
    ) {
      const quotedFields = tableConfig.databaseFields.map(
        (field) => `"${field}"`,
      );
      const { rows } = await pool.query(/* sql */ `
        SELECT ${quotedFields.join(", ")} 
        FROM ${dbConfig.schema}."${tableConfig.tableName}"`);

      return rows;
    }

    // Build query with base table fields
    let query = "SELECT ";

    // Add base table fields
    const baseFields = tableConfig.databaseFields
      .map((field) => `t."${field}" as "${field}"`)
      .join(", ");

    query += baseFields;

    // Add related fields using JSON aggregation
    for (const relation of tableConfig.relationalFields) {
      // Special case for tracks -> artist (one-to-one where foreign key is in tracks table)
      if (
        tableConfig.tableName === "tracks" &&
        relation.fieldName === "artist"
      ) {
        query += `,
          (SELECT jsonb_build_object(
            ${relation.fields
              .map(
                (f, i) =>
                  `'${f}', f."${f}"${i < relation.fields.length - 1 ? "," : ""}`,
              )
              .join("")}
          )
          FROM ${dbConfig.schema}."users" f
          WHERE f."id" = t."artist_id"
          LIMIT 1
          ) as "${relation.fieldName}"`;
        continue;
      }

      // Special case for releases -> creator (one-to-one where foreign key is in releases table)
      if (
        tableConfig.tableName === "releases" &&
        relation.fieldName === "creator"
      ) {
        query += `,
          (SELECT jsonb_build_object(
            ${relation.fields
              .map(
                (f, i) =>
                  `'${f}', f."${f}"${i < relation.fields.length - 1 ? "," : ""}`,
              )
              .join("")}
          )
          FROM ${dbConfig.schema}."users" f
          WHERE f."id" = t."creator_id"
          LIMIT 1
          ) as "${relation.fieldName}"`;
        continue;
      }

      if (relation.isArray) {
        // Handle many-to-many relationships with junction tables
        if (relation.junctionTable) {
          // Special case for releases -> tags (through release_tags)
          if (
            tableConfig.tableName === "releases" &&
            relation.fieldName === "tags"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."tags" f
                    JOIN ${dbConfig.schema}."release_tags" j
                      ON j."tag_id" = f."id"
                    WHERE j."release_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for releases -> collaborators (through release_collaborators)
          if (
            tableConfig.tableName === "releases" &&
            relation.fieldName === "collaborators"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                  FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")},
                          j."type" as "collaborator_type"
                    FROM ${dbConfig.schema}."users" f
                    JOIN ${dbConfig.schema}."release_collaborators" j
                      ON j."collaborator_id" = f."id"
                    WHERE j."release_id" = t."id"
                  ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for releases -> tracks (through release_tracks)
          else if (
            tableConfig.tableName === "releases" &&
            relation.fieldName === "tracks"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."tracks" f
                    JOIN ${dbConfig.schema}."release_tracks" j
                      ON j."track_id" = f."id"
                    WHERE j."release_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for tracks -> collaborators (through collaborators junction table)
          else if (
            tableConfig.tableName === "tracks" &&
            relation.fieldName === "collaborators"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")},
                          j."type" as "collaborator_type"
                    FROM ${dbConfig.schema}."users" f
                    JOIN ${dbConfig.schema}."collaborators" j
                      ON j."collaborator_id" = f."id"
                    WHERE j."track_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for tracks -> tags (through tracks_tags)
          else if (
            tableConfig.tableName === "tracks" &&
            relation.fieldName === "tags"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."tags" f
                    JOIN ${dbConfig.schema}."tracks_tags" j
                      ON j."tag_id" = f."id"
                    WHERE j."track_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for tracks -> releases (through release_tracks)
          else if (
            tableConfig.tableName === "tracks" &&
            relation.fieldName === "releases"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."releases" f
                    JOIN ${dbConfig.schema}."release_tracks" j
                      ON j."release_id" = f."id"
                    WHERE j."track_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for tags -> tracks (through tracks_tags)
          else if (
            tableConfig.tableName === "tags" &&
            relation.fieldName === "tracks"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."tracks" f
                    JOIN ${dbConfig.schema}."tracks_tags" j
                      ON j."track_id" = f."id"
                    WHERE j."tag_id" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for tags -> releases (through release_tags, and genre matching)
          else if (
            tableConfig.tableName === "tags" &&
            relation.fieldName === "releases"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                 FROM (
                    -- Get releases associated via junction table
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."releases" f
                    JOIN ${dbConfig.schema}."release_tags" j
                      ON j."release_id" = f."id"
                    WHERE j."tag_id" = t."id"
                    
                    UNION
                    
                    -- Get releases that have this tag as their genre
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."releases" f
                    WHERE f."genre" = t."id"
                 ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
        } else {
          // Handle one-to-many relationships (foreign key in the related table)
          // Special case for users -> tracks
          if (
            tableConfig.tableName === "users" &&
            relation.fieldName === "tracks"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                  FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."tracks" f
                    WHERE f."artist_id" = t."id"
                  ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
          // Special case for users -> releases
          else if (
            tableConfig.tableName === "users" &&
            relation.fieldName === "releases"
          ) {
            query += `,
              COALESCE(
                (SELECT jsonb_agg(rel_data)
                  FROM (
                    SELECT ${relation.fields.map((f) => `f."${f}"`).join(", ")}
                    FROM ${dbConfig.schema}."releases" f
                    WHERE f."creator_id" = t."id"
                  ) rel_data
                ), '[]'::jsonb
              ) as "${relation.fieldName}"`;
          }
        }
      } else {
        // Handle standard one-to-one relationships
        query += `,
          (SELECT jsonb_build_object(
            ${relation.fields
              .map(
                (f, i) =>
                  `'${f}', f."${f}"${i < relation.fields.length - 1 ? "," : ""}`,
              )
              .join("")}
          )
          FROM ${dbConfig.schema}."${relation.foreignTable}" f
          WHERE f."${relation.foreignKey}" = t."${tableConfig.primaryKey}"
          LIMIT 1
          ) as "${relation.fieldName}"`;
      }
    }

    // Complete query
    query += ` FROM ${dbConfig.schema}."${tableConfig.tableName}" t`;

    // Log the full query for debugging
    logger.debug(`Generated SQL query for ${tableConfig.tableName}:`, query);

    // Execute query
    const { rows } = await pool.query(query);

    await pool.end();
    return rows;
  } catch (error) {
    logError(`Error fetching records from ${tableConfig.tableName}:`, error);

    await pool.end();
    throw error;
  }
};

/**
 * Get a single record with its relationships
 * @param tableConfig Table configuration
 * @param recordId Record ID
 */
export const getRecordWithRelationships = async (
  tableConfig: TableConfig,
  recordId: string | number,
) => {
  const pool = createDBPool();

  let client: PoolClient | undefined;

  try {
    client = await pool.connect();

    // First get the base record
    const baseQuery = `
      SELECT ${tableConfig.databaseFields.map((field) => `"${field}"`).join(", ")}
      FROM ${dbConfig.schema}."${tableConfig.tableName}"
      WHERE "${tableConfig.primaryKey}" = $1
    `;

    logger.debug(
      `Executing base query for ${tableConfig.tableName}:`,
      baseQuery,
    );
    const baseResult = await client.query(baseQuery, [recordId]);

    // If record doesn't exist or no relationships defined, return early
    if (
      baseResult.rows.length === 0 ||
      !tableConfig.relationalFields ||
      tableConfig.relationalFields.length === 0
    ) {
      if (baseResult.rows.length === 0) {
        logger.warn(
          `Record with ID ${recordId} not found in ${tableConfig.tableName}`,
        );
      }
      return baseResult.rows[0] || null;
    }

    const record = baseResult.rows[0];
    logger.debug(
      `Found base record for ${tableConfig.tableName} ID: ${recordId}`,
    );

    // Process each relationship
    for (const relation of tableConfig.relationalFields) {
      try {
        // Special case for tracks -> artist
        if (
          tableConfig.tableName === "tracks" &&
          relation.fieldName === "artist"
        ) {
          const query = `
            SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
            FROM ${dbConfig.schema}."users"
            WHERE "id" = $1
            LIMIT 1
          `;

          const relatedResult = await client.query(query, [record.artist_id]);
          record[relation.fieldName] = relatedResult.rows[0] || null;

          if (relatedResult.rows[0]) {
            logger.debug(`Fetched artist relation for track ID: ${recordId}`);
          } else {
            logger.warn(
              `Artist not found for track ID: ${recordId}, artist_id: ${record.artist_id}`,
            );
          }

          continue;
        }

        // Special case for releases -> creator
        if (
          tableConfig.tableName === "releases" &&
          relation.fieldName === "creator"
        ) {
          const query = `
            SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
            FROM ${dbConfig.schema}."users"
            WHERE "id" = $1
            LIMIT 1
          `;

          const relatedResult = await client.query(query, [record.creator_id]);
          record[relation.fieldName] = relatedResult.rows[0] || null;

          if (relatedResult.rows[0]) {
            logger.debug(
              `Fetched creator relation for release ID: ${recordId}`,
            );
          } else {
            logger.warn(
              `Creator not found for release ID: ${recordId}, creator_id: ${record.creator_id}`,
            );
          }

          continue;
        }

        if (relation.isArray) {
          if (relation.junctionTable) {
            // Handle many-to-many relationships...
            // This section covers all junction table relationships
            // like releases->collaborators, tracks->tags, etc.

            // biome-ignore lint/suspicious/noImplicitAnyLet: <explanation>
            let query;
            // biome-ignore lint/suspicious/noImplicitAnyLet: <explanation>
            let params;

            // Special case for releases -> tags
            if (
              tableConfig.tableName === "releases" &&
              relation.fieldName === "tags"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `t."${f}"`).join(", ")}
                FROM ${dbConfig.schema}."tags" t
                JOIN ${dbConfig.schema}."release_tags" j
                  ON j."tag_id" = t."id"
                WHERE j."release_id" = $1
              `;
              params = [recordId];
            }
            // Special case for releases -> collaborators
            else if (
              tableConfig.tableName === "releases" &&
              relation.fieldName === "collaborators"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `u."${f}"`).join(", ")},
                      rc."type" as collaborator_type
                FROM ${dbConfig.schema}."users" u
                JOIN ${dbConfig.schema}."release_collaborators" rc
                  ON rc."collaborator_id" = u."id"
                WHERE rc."release_id" = $1
              `;
              params = [recordId];
            }
            // Special case for releases -> tracks
            else if (
              tableConfig.tableName === "releases" &&
              relation.fieldName === "tracks"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `t."${f}"`).join(", ")}
                FROM ${dbConfig.schema}."tracks" t
                JOIN ${dbConfig.schema}."release_tracks" j
                  ON j."track_id" = t."id"
                WHERE j."release_id" = $1
              `;
              params = [recordId];
            }
            // Special case for tracks -> collaborators
            else if (
              tableConfig.tableName === "tracks" &&
              relation.fieldName === "collaborators"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `u."${f}"`).join(", ")},
                       c."type" as collaborator_type
                FROM ${dbConfig.schema}."users" u
                JOIN ${dbConfig.schema}."collaborators" c
                  ON c."collaborator_id" = u."id"
                WHERE c."track_id" = $1
              `;
              params = [recordId];
            }
            // Special case for tracks -> tags
            else if (
              tableConfig.tableName === "tracks" &&
              relation.fieldName === "tags"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `t."${f}"`).join(", ")}
                FROM ${dbConfig.schema}."tags" t
                JOIN ${dbConfig.schema}."tracks_tags" j
                  ON j."tag_id" = t."id"
                WHERE j."track_id" = $1
              `;
              params = [recordId];
            }
            // Special case for tracks -> releases
            else if (
              tableConfig.tableName === "tracks" &&
              relation.fieldName === "releases"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `r."${f}"`).join(", ")}
                FROM ${dbConfig.schema}."releases" r
                JOIN ${dbConfig.schema}."release_tracks" j
                  ON j."release_id" = r."id"
                WHERE j."track_id" = $1
              `;
              params = [recordId];
            }
            // Special case for tags -> tracks
            else if (
              tableConfig.tableName === "tags" &&
              relation.fieldName === "tracks"
            ) {
              query = `
                SELECT ${relation.fields.map((f) => `t."${f}"`).join(", ")}
                FROM ${dbConfig.schema}."tracks" t
                JOIN ${dbConfig.schema}."tracks_tags" j
                  ON j."track_id" = t."id"
                WHERE j."tag_id" = $1
              `;
              params = [recordId];
            }
            // Special case for tags -> releases (through release_tags and genre matching)
            else if (
              tableConfig.tableName === "tags" &&
              relation.fieldName === "releases"
            ) {
              query = `
                SELECT DISTINCT ${relation.fields.map((f) => `r."${f}"`).join(", ")}
                FROM (
                  -- Get releases associated via release_tags junction table
                  SELECT r.*
                  FROM ${dbConfig.schema}."releases" r
                  JOIN ${dbConfig.schema}."release_tags" j
                    ON j."release_id" = r."id"
                  WHERE j."tag_id" = $1
                  
                  UNION
                  
                  -- Get releases that have this tag as their genre
                  SELECT r.*
                  FROM ${dbConfig.schema}."releases" r
                  WHERE r."genre" = $1
                ) r
              `;
              params = [recordId];
            }

            if (query && params) {
              const relatedResult = await client.query(query, params);
              record[relation.fieldName] = relatedResult.rows;
              logger.debug(
                `Fetched ${relation.fieldName} relation (${relatedResult.rows.length} items) for ${tableConfig.tableName} ID: ${recordId}`,
              );
            } else {
              logger.warn(
                `No query defined for ${relation.fieldName} relation in ${tableConfig.tableName}`,
              );
              record[relation.fieldName] = [];
            }
          } else {
            // Handle one-to-many relationships
            // Special case for users -> tracks
            if (
              tableConfig.tableName === "users" &&
              relation.fieldName === "tracks"
            ) {
              const query = `
                SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
                FROM ${dbConfig.schema}."tracks"
                WHERE "artist_id" = $1
              `;

              const relatedResult = await client.query(query, [recordId]);
              record[relation.fieldName] = relatedResult.rows;
              logger.debug(
                `Fetched tracks relation (${relatedResult.rows.length} items) for user ID: ${recordId}`,
              );
            }
            // Special case for users -> releases
            else if (
              tableConfig.tableName === "users" &&
              relation.fieldName === "releases"
            ) {
              const query = `
                SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
                FROM ${dbConfig.schema}."releases"
                WHERE "creator_id" = $1
              `;

              const relatedResult = await client.query(query, [recordId]);
              record[relation.fieldName] = relatedResult.rows;
              logger.debug(
                `Fetched releases relation (${relatedResult.rows.length} items) for user ID: ${recordId}`,
              );
            }
          }
        } else {
          // Standard one-to-one relationships
          const query = `
            SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
            FROM ${dbConfig.schema}."${relation.foreignTable}"
            WHERE "${relation.foreignKey}" = $1
            LIMIT 1
          `;

          const relatedResult = await client.query(query, [recordId]);
          record[relation.fieldName] = relatedResult.rows[0] || null;

          if (relatedResult.rows[0]) {
            logger.debug(
              `Fetched ${relation.fieldName} relation for ${tableConfig.tableName} ID: ${recordId}`,
            );
          } else {
            logger.warn(
              `${relation.fieldName} not found for ${tableConfig.tableName} ID: ${recordId}`,
            );
          }
        }
      } catch (relationError) {
        logError(
          `Error fetching ${relation.fieldName} for ${tableConfig.tableName} ID: ${recordId}:`,
          relationError,
        );

        // Set empty value based on relation type
        record[relation.fieldName] = relation.isArray ? [] : null;
      }
    }

    logger.debug(
      `Completed fetching all relationships for ${tableConfig.tableName} ID: ${recordId}`,
    );
    return record;
  } catch (error) {
    logError(
      `Error fetching record with ID ${recordId} from ${tableConfig.tableName}:`,
      error,
    );
    throw error;
  } finally {
    if (client) {
      client.release();
    }
    await pool.end();
  }
};

/**
 * Debug function to test and validate SQL queries for a table
 */
export const debugTableQueries = async (tableConfig: TableConfig) => {
  const pool = createDBPool();

  try {
    logger.info(`Debugging queries for table: ${tableConfig.tableName}`);

    // 1. Test a simple query to get table column types
    logger.info("Step 1: Getting column types...");
    const columnQuery = `
        SELECT column_name, data_type, udt_name
        FROM information_schema.columns
        WHERE table_schema = $1 AND table_name = $2
      `;

    const columnResult = await pool.query(columnQuery, [
      dbConfig.schema || "public",
      tableConfig.tableName,
    ]);
    logger.info(
      `Column information for ${tableConfig.tableName}:`,
      columnResult.rows,
    );

    // 2. Test a simple query to get a sample record
    logger.info("Step 2: Getting a sample record...");
    const sampleQuery = `
        SELECT * FROM ${dbConfig.schema || "public"}."${tableConfig.tableName}" 
        LIMIT 1
      `;

    const sampleResult = await pool.query(sampleQuery);
    if (sampleResult.rows.length === 0) {
      logger.info(`No records found in ${tableConfig.tableName}`);
      await pool.end();
      return;
    }

    const sampleRecord = sampleResult.rows[0];
    const recordId = sampleRecord[tableConfig.primaryKey];
    logger.info(`Sample record ID: ${recordId}`);

    // 3. Verify databaseFields
    logger.info("Step 3: Validating databaseFields...");
    const validFields = columnResult.rows.map((row) => row.column_name);
    const invalidFields = tableConfig.databaseFields.filter(
      (field) => !validFields.includes(field),
    );

    if (invalidFields.length > 0) {
      logger.warn(
        `Invalid database fields in config: ${invalidFields.join(", ")}`,
      );
    } else {
      logger.info(`All databaseFields are valid for ${tableConfig.tableName}`);
    }

    // 4. Test each relationship query individually
    if (
      tableConfig.relationalFields &&
      tableConfig.relationalFields.length > 0
    ) {
      logger.info("Step 4: Testing each relationship...");

      for (const relation of tableConfig.relationalFields) {
        logger.info(`Testing relationship: ${relation.fieldName}`);

        try {
          // Special case for releases -> creator
          if (
            tableConfig.tableName === "releases" &&
            relation.fieldName === "creator"
          ) {
            const creatorQuery = `
                SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
                FROM ${dbConfig.schema || "public"}."${relation.foreignTable}"
                WHERE "id" = $1
              `;

            const creatorResult = await pool.query(creatorQuery, [
              sampleRecord.creator_id,
            ]);
            logger.info("Creator relationship result:", creatorResult.rows);
            continue;
          }

          // Special case for tracks -> artist
          if (
            tableConfig.tableName === "tracks" &&
            relation.fieldName === "artist"
          ) {
            const artistQuery = `
                SELECT ${relation.fields.map((f) => `"${f}"`).join(", ")}
                FROM ${dbConfig.schema || "public"}."${relation.foreignTable}"
                WHERE "id" = $1
              `;

            const artistResult = await pool.query(artistQuery, [
              sampleRecord.artist_id,
            ]);
            logger.info("Artist relationship result:", artistResult.rows);
            continue;
          }

          if (relation.isArray) {
            if (relation.junctionTable) {
              // Determine proper foreign key based on table and relation
              let localKey: string;
              if (tableConfig.tableName === "releases") {
                localKey = "release_id";
              } else if (tableConfig.tableName === "tracks") {
                localKey = "track_id";
              } else if (tableConfig.tableName === "tags") {
                localKey = "tag_id";
              } else if (tableConfig.tableName === "users") {
                localKey = "user_id";
              } else {
                localKey = tableConfig.primaryKey;
              }

              // Test junction table relationship
              const junctionQuery = `
                  SELECT j.*, f."${relation.foreignPrimaryKey}"
                  FROM ${dbConfig.schema || "public"}."${relation.junctionTable}" j
                  JOIN ${dbConfig.schema || "public"}."${relation.foreignTable}" f
                    ON j."${relation.foreignKey}" = f."${relation.foreignPrimaryKey}"
                  WHERE j."${localKey}" = $1
                  LIMIT 5
                `;

              logger.info(`Junction query: ${junctionQuery}`);
              const junctionResult = await pool.query(junctionQuery, [
                recordId,
              ]);
              logger.info(
                `Junction relationship ${relation.fieldName} result:`,
                junctionResult.rows,
              );
            } else {
              // Test one-to-many relationship
              const oneToManyQuery = `
                  SELECT *
                  FROM ${dbConfig.schema || "public"}."${relation.foreignTable}"
                  WHERE "${relation.foreignKey}" = $1
                  LIMIT 5
                `;

              logger.info(`One-to-many query: ${oneToManyQuery}`);
              const oneToManyResult = await pool.query(oneToManyQuery, [
                recordId,
              ]);
              logger.info(
                `One-to-many relationship ${relation.fieldName} result:`,
                oneToManyResult.rows,
              );
            }
          } else {
            // Test one-to-one relationship
            const oneToOneQuery = `
                SELECT *
                FROM ${dbConfig.schema || "public"}."${relation.foreignTable}"
                WHERE "${relation.foreignKey}" = $1
                LIMIT 1
              `;

            logger.info(`One-to-one query: ${oneToOneQuery}`);
            const oneToOneResult = await pool.query(oneToOneQuery, [recordId]);
            logger.info(
              `One-to-one relationship ${relation.fieldName} result:`,
              oneToOneResult.rows,
            );
          }
        } catch (error) {
          logError(`Error testing relationship ${relation.fieldName}:`, error);
        }
      }
    }

    await pool.end();
    logger.info(`Debug queries completed for ${tableConfig.tableName}`);
  } catch (error) {
    logError(`Error debugging queries for ${tableConfig.tableName}:`, error);
    await pool.end();
    throw error;
  }
};

/**
 * Inspect the junction tables to understand their schema
 */
export const inspectJunctionTables = async (tableConfig: TableConfig) => {
  if (!tableConfig.relationalFields) return;

  const junctionTables = tableConfig.relationalFields
    .filter((rel) => rel.junctionTable)
    .map((rel) => rel.junctionTable);

  if (junctionTables.length === 0) return;

  const pool = createDBPool();

  try {
    for (const junctionTable of junctionTables) {
      if (!junctionTable) continue;

      logger.info(`Inspecting junction table: ${junctionTable}`);

      // Get column information
      const columnQuery = `
          SELECT column_name, data_type, udt_name
          FROM information_schema.columns
          WHERE table_schema = $1 AND table_name = $2
        `;

      const columnResult = await pool.query(columnQuery, [
        dbConfig.schema || "public",
        junctionTable,
      ]);
      logger.info(`Columns in ${junctionTable}:`, columnResult.rows);

      // Get a sample row
      const sampleQuery = `
          SELECT * FROM ${dbConfig.schema || "public"}."${junctionTable}"
          LIMIT 1
        `;

      const sampleResult = await pool.query(sampleQuery);
      logger.info(`Sample data in ${junctionTable}:`, sampleResult.rows);
    }

    await pool.end();
  } catch (error) {
    logError("Error inspecting junction tables:", error);
    await pool.end();
  }
};

export const listenForChanges = async (
  callback: (payload: unknown, tableConfig: TableConfig) => Promise<void>,
) => {
  try {
    // connect sub
    await subscriber.connect();
    logger.info("Connected to the origin postgres database for listening");

    // setup listeners for each table
    for (const table of tableConfigs) {
      const channel = `${table.tableName}_changes`;

      subscriber.listenTo(channel);

      subscriber.notifications.on(channel, async (payload) => {
        try {
          await callback(payload, table);
        } catch (error) {
          logError(
            `Error processing notification for ${table.tableName}`,
            error,
          );
        }
      });

      logger.info(`Listening for changes on ${channel}`);
    }
  } catch (error) {
    logError("Error listening for changes", error);
    console.error(error);
    throw error;
  }
};

export const closeDatabase = async () => {
  try {
    await subscriber.close();
    await pool.end();
    logger.info("Closed connection to the origin postgres database");
  } catch (error) {
    logError("Error closing connection to the origin postgres database", error);
    throw error;
  }
};
