import { type Index, MeiliSearch } from "meilisearch";
import { meilisearchClient } from "../config/meilisearch";
import { logError, logger } from "../utils/logger";

import { tableConfigs } from "../config/tables";

// Local runtime cache for indexes
const indexes = new Map<string, Index>();

/**
 * Setup indexes in Meilisearch based on table configurations
 * @returns Promise<void>
 */
const setupIndexes = async () => {
  for (const table of tableConfigs) {
    try {
      // create or get the index
      const index = meilisearchClient.index(table.indexName);
      indexes.set(table.tableName, index);

      // update settings
      await index.updateSettings({
        searchableAttributes: table.searchableAttributes,
        filterableAttributes: table.filterableAttributes as string[],
        sortableAttributes: table.sortableAttributes,
        rankingRules: table.rankingRules,
      });

      logger.info(`Index ${table.indexName} setup successfully`);
    } catch (error) {
      logError(`Error setting up index ${table.indexName}`, error);
      throw error;
    }
  }
};

/**
 * Initialize Meilisearch client and setup indexes
 * @returns Promise<MeiliSearch> (MeiliSearch client instance)
 */
export const initializeMeilisearch = async () => {
  try {
    await meilisearchClient.health();
    logger.info("Connected to Meilisearch");

    // setup indexes
    await setupIndexes();

    return meilisearchClient;
  } catch (error) {
    logError("Error connecting to Meilisearch", error);
    throw error;
  }
};

/**
 * Add or update documents in an index
 * @param indexName name of the index
 * @param documents array of documents to add/update
 * @returns Promise<void>
 */
export const addOrUpdateDocuments = async (
  indexName: string,
  documents: Record<string, unknown>[],
) => {
  try {
    if (documents.length === 0) {
      return;
    }

    const index = indexes.get(indexName);
    if (!index) {
      throw new Error(`Index ${indexName} not found`);
    }

    const response = await index.addDocuments(documents, {
      primaryKey: "id",
    });
    logger.debug(
      `Added/updated ${documents.length} documents to index ${indexName}`,
      response,
    );
  } catch (error) {
    logError(`Error adding/updating documents to index ${indexName}`, error);
    throw error;
  }
};

/**
 * Delete documents from an index
 * @param indexName name of the index
 * @param documentIds IDs of the documents to delete
 * @returns Promise<EnqueuedTask | undefined> (result of the delete operation)
 */
export const deleteDocuments = async (
  indexName: string,
  documentIds: string[],
) => {
  try {
    if (documentIds.length === 0) {
      return;
    }

    const index = indexes.get(indexName);
    if (!index) {
      throw new Error(`Index ${indexName} not found`);
    }

    const response = await index.deleteDocuments(documentIds);
    logger.debug(
      `Deleted ${documentIds.length} documents from index ${indexName}`,
      response,
    );
    return response;
  } catch (error) {
    logError(`Error deleting documents from index ${indexName}`, error);
    throw error;
  }
};
