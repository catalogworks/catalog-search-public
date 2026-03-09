/**
 * configuration for cascading updates with safety controls
 */
export interface CascadingUpdateConfig {
  /** whether cascading updates are enabled globally */
  enabled: boolean;
  /** maximum number of dependent records to update in a single batch */
  batchSize: number;
  /** maximum number of dependent records to process per source record update */
  maxDependentRecords: number;
  /** delay between batches in milliseconds to prevent overwhelming the system */
  batchDelayMs: number;
  /** tables for which cascading updates should be disabled */
  disabledForTables: string[];
  /** enable detailed logging for cascading updates */
  verbose: boolean;
  /** maximum concurrent cascading update operations */
  maxConcurrentUpdates: number;
}

export const cascadingUpdateConfig: CascadingUpdateConfig = {
  enabled: process.env.CASCADING_UPDATES_ENABLED !== "false", // defaults to enabled
  batchSize: Number.parseInt(process.env.CASCADING_UPDATES_BATCH_SIZE || "50"),
  maxDependentRecords: Number.parseInt(
    process.env.CASCADING_UPDATES_MAX_DEPENDENT_RECORDS || "1000",
  ),
  batchDelayMs: Number.parseInt(
    process.env.CASCADING_UPDATES_BATCH_DELAY_MS || "100",
  ),
  disabledForTables: process.env.CASCADING_UPDATES_DISABLED_TABLES
    ? process.env.CASCADING_UPDATES_DISABLED_TABLES.split(",")
    : [],
  verbose: process.env.CASCADING_UPDATES_VERBOSE === "true",
  maxConcurrentUpdates: Number.parseInt(
    process.env.CASCADING_UPDATES_MAX_CONCURRENT || "3",
  ),
};
