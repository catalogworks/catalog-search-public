/**
 * Utility functions for converting PostgreSQL timestamp strings to Unix timestamps
 * for use in Meilisearch filtering and sorting
 */

import { logger } from "./logger";

// Type for records that may have date fields
interface RecordWithDateFields {
  publish_date?: string | null;
  release_date?: string | null;
  [key: string]: unknown;
}

// Type for records with added timestamp fields
interface RecordWithTimestamps extends RecordWithDateFields {
  publish_date_timestamp?: number | null;
  release_date_timestamp?: number | null;
}

/**
 * Converts a PostgreSQL timestamp string to Unix timestamp (seconds since epoch)
 * @param timestampString - PostgreSQL timestamp string (e.g., "2023-01-01 12:00:00")
 * @returns Unix timestamp in seconds, or null if input is invalid
 */
export function convertToUnixTimestamp(
  timestampString: string | null | undefined,
): number | null {
  if (!timestampString) {
    return null;
  }

  try {
    const date = new Date(timestampString);

    // Check if the date is valid
    if (Number.isNaN(date.getTime())) {
      logger.warn(`Invalid timestamp string: ${timestampString}`);
      return null;
    }

    // Convert to Unix timestamp (seconds since epoch)
    return Math.floor(date.getTime() / 1000);
  } catch (error) {
    logger.warn(`Error converting timestamp ${timestampString}:`, error);
    return null;
  }
}

/**
 * Adds timestamp fields to a record based on its date fields
 * Currently handles: publish_date -> publish_date_timestamp, release_date -> release_date_timestamp
 * @param record - The record to process
 * @returns The record with added timestamp fields
 */
export function addTimestampFields(
  record: RecordWithDateFields,
): RecordWithTimestamps {
  const updatedRecord = { ...record };

  // Convert publish_date to publish_date_timestamp
  if (record.publish_date !== undefined) {
    updatedRecord.publish_date_timestamp = convertToUnixTimestamp(
      record.publish_date,
    );
  }

  // Convert release_date to release_date_timestamp
  if (record.release_date !== undefined) {
    updatedRecord.release_date_timestamp = convertToUnixTimestamp(
      record.release_date,
    );
  }

  return updatedRecord;
}

/**
 * Processes an array of records to add timestamp fields
 * @param records - Array of records to process
 * @returns Array of records with added timestamp fields
 */
export function addTimestampFieldsToRecords(
  records: RecordWithDateFields[],
): RecordWithTimestamps[] {
  return records.map((record) => addTimestampFields(record));
}
