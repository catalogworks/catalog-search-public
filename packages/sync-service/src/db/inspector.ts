import type { Pool } from "pg";
import { dbConfig } from "../config/db";
import type { TableConfig } from "../types/config";
import { createDBPool } from "../utils/createPool";
import { logError, logger } from "../utils/logger";

/**
 * Utility to inspect junction tables and related schemas
 * This will help diagnose relationship mapping issues
 */
export const inspectSchemaRelationships = async () => {
  const pool = createDBPool();

  try {
    logger.info("Inspecting schema relationships...");

    // Check junction tables
    const junctionTables = ["release_tags", "release_tracks", "tracks_tags"];
    for (const tableName of junctionTables) {
      await inspectTableSchema(pool, tableName);

      // Get a sample row to confirm structure
      const sampleQuery = /* sql */ `
        SELECT * FROM ${dbConfig.schema}."${tableName}"
        LIMIT 1
      `;
      const sampleResult = await pool.query(sampleQuery);
      logger.info(`Sample row from ${tableName}:`, sampleResult.rows[0]);
    }

    // Check primary tables
    const primaryTables = ["users", "releases", "tracks", "tags"];
    for (const tableName of primaryTables) {
      await inspectTableSchema(pool, tableName);

      // Check foreign keys for this table
      await inspectForeignKeys(pool, tableName);
    }

    await pool.end();
    logger.info("Schema relationship inspection complete");
  } catch (error) {
    logError("Error inspecting schema relationships:", error);
    await pool.end();
  }
};

/**
 * Inspect the schema details of a specific table
 */
async function inspectTableSchema(pool: Pool, tableName: string) {
  try {
    logger.info(`Inspecting schema for table: ${tableName}`);

    // Get column information
    const columnQuery = /* sql */ `
      SELECT column_name, data_type, udt_name, is_nullable
      FROM information_schema.columns
      WHERE table_schema = $1 AND table_name = $2
      ORDER BY ordinal_position
    `;

    const columnResult = await pool.query(columnQuery, [
      dbConfig.schema || "public",
      tableName,
    ]);
    logger.info(`Columns in ${tableName}:`, columnResult.rows);

    // Get primary key information
    const pkQuery = /* sql */ `
      SELECT a.attname as column_name
      FROM pg_index i
      JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey)
      WHERE i.indrelid = $1::regclass AND i.indisprimary
    `;

    const pkResult = await pool.query(pkQuery, [
      `${dbConfig.schema || "public"}.${tableName}`,
    ]);
    logger.info(
      `Primary key columns in ${tableName}:`,
      pkResult.rows.map((row) => row.column_name),
    );
  } catch (error) {
    logError(`Error inspecting schema for table ${tableName}:`, error);
  }
}

/**
 * Inspect foreign key relationships for a table
 */
async function inspectForeignKeys(pool: Pool, tableName: string) {
  try {
    logger.info(`Inspecting foreign keys for table: ${tableName}`);

    // Get foreign key information
    const fkQuery = /* sql */ `
      SELECT
        tc.constraint_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name = $1
        AND tc.table_schema = $2
    `;

    const fkResult = await pool.query(fkQuery, [
      tableName,
      dbConfig.schema || "public",
    ]);
    logger.info(`Foreign keys in ${tableName}:`, fkResult.rows);

    // Get tables that reference this table
    const refQuery = /* sql */ `
      SELECT
        tc.table_name AS referencing_table,
        kcu.column_name AS referencing_column,
        ccu.column_name AS referenced_column
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND ccu.table_name = $1
        AND tc.table_schema = $2
    `;

    const refResult = await pool.query(refQuery, [
      tableName,
      dbConfig.schema || "public",
    ]);
    logger.info(`Tables referencing ${tableName}:`, refResult.rows);
  } catch (error) {
    logError(`Error inspecting foreign keys for table ${tableName}:`, error);
  }
}

/**
 * Runs a schema inspection to diagnose relationship mapping issues
 * @returns Promise<boolean> - true if successful, false otherwise
 */
export const runSchemaInspection = async () => {
  try {
    await inspectSchemaRelationships();
    return true;
  } catch (error) {
    logError("Schema inspection failed:", error);
    return false;
  }
};
