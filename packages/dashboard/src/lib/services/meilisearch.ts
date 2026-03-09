import {
  type EnqueuedTask,
  type Index,
  type KeyCreation,
  MeiliSearch,
  type Settings as MeiliSettings,
  type SearchParams,
  type SearchResponse,
  type TasksQuery,
} from "meilisearch";

import { browser } from "$app/environment";
import { meilisearchReady } from "$lib/stores/meilisearch-ready";
import { settings } from "$lib/stores/settings";
import type {
  MeiliSearchHealth,
  MeiliSearchIndex,
  MeiliSearchKey,
  MeiliSearchStats,
  MeiliSearchTask,
  NewKeyParams,
  PaginationParams,
} from "$lib/types";
import { get } from "svelte/store";

// Singleton instance for client
let client: MeiliSearch | null = null;

export const getClient = (): MeiliSearch | null => {
  if (!browser) return null;

  if (!get(meilisearchReady)) {
    console.warn("credentials not ready yet");
    return null;
  }

  const { host, apiKey } = get(settings);

  // biome-ignore lint/suspicious/noExplicitAny: <explanation>
  if (
    !client ||
    (client as any)._host !== host ||
    (client as any)._apiKey !== apiKey
  ) {
    client = new MeiliSearch({
      host,
      apiKey,
    });
  }
  return client;
};

// Indexes
export const getIndexes = async (): Promise<{
  results: MeiliSearchIndex[];
}> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const indexes = await client.getIndexes();

  const results = indexes.results.map(async (index) => ({
    uid: index.uid,
    primaryKey: index.primaryKey,
    createdAt: index.createdAt,
    updatedAt: index.updatedAt,
    stats: {
      numberOfDocuments: await client
        .getStats()
        .then((stats) => stats.indexes[index.uid]?.numberOfDocuments),
      isIndexing: await client
        .getTasks()
        .then((tasks) =>
          tasks.results.some(
            (task) =>
              task.status === "enqueued" ||
              task.status === "processing" ||
              task.status === "failed",
          ),
        ),
    },
  }));

  return {
    results: await Promise.all(results),
  };
};

export const getIndex = async (indexUid: string): Promise<Index> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  return client.index(indexUid);
};

export const createIndex = async (
  uid: string,
  options: { primaryKey?: string } = {},
): Promise<EnqueuedTask> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  return await client.createIndex(uid, options);
};

export const deleteIndex = async (uid: string): Promise<EnqueuedTask> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  return await client.deleteIndex(uid);
};

// Documents
export const getDocuments = async (
  indexUid: string,
  options: PaginationParams = {},
): Promise<{ results: any[] }> => {
  const index = await getIndex(indexUid);
  return await index.getDocuments(options);
};

export const addDocuments = async (
  indexUid: string,
  documents: any[],
  options: { primaryKey?: string } = {},
): Promise<EnqueuedTask> => {
  const index = await getIndex(indexUid);
  return await index.addDocuments(documents, options);
};

export const deleteDocument = async (
  indexUid: string,
  documentId: string | number,
): Promise<EnqueuedTask> => {
  const index = await getIndex(indexUid);
  return await index.deleteDocument(documentId);
};

// Search
export const search = async <T = any>(
  indexUid: string,
  query: string,
  options: SearchParams = {},
): Promise<SearchResponse<T>> => {
  const index = await getIndex(indexUid);
  const res = await index.search(query, options);
  return res;
};

// Settings
export const getSettings = async (indexUid: string): Promise<MeiliSettings> => {
  const index = await getIndex(indexUid);
  return await index.getSettings();
};

export const updateSettings = async (
  indexUid: string,
  settings: Partial<MeiliSettings>,
): Promise<EnqueuedTask> => {
  const index = await getIndex(indexUid);
  return await index.updateSettings(settings);
};

// API Keys
export const getKeys = async (): Promise<{ results: MeiliSearchKey[] }> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const result = await client.getKeys();
  const keys = result.results.map((key) => ({
    key: key.key,
    name: key.name ? key.name : undefined,
    description: key.description ? key.description : undefined,
    uid: key.uid,
    actions: key.actions,
    indexes: key.indexes,
    expiresAt: key.expiresAt,
    createdAt: key.createdAt,
    updatedAt: key.updatedAt,
  }));

  return {
    results: keys,
  };
};

export const getKey = async (keyOrUid: string): Promise<MeiliSearchKey> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const result = await client.getKey(keyOrUid);

  return {
    key: result.key,
    name: result.name ? result.name : undefined,
    description: result.description ? result.description : undefined,
    uid: result.uid,
    actions: result.actions,
    indexes: result.indexes,
    expiresAt: result.expiresAt,
    createdAt: result.createdAt,
    updatedAt: result.updatedAt,
  };
};

export const createKey = async (
  options: NewKeyParams,
): Promise<MeiliSearchKey> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const keyCreation: KeyCreation = {
    name: options.name,
    description: options.description,
    actions: options.actions,
    indexes: options.indexes,
    expiresAt: new Date(options.expiresAt || Date.now() + 60 * 60 * 1000),
  };
  const result = await client.createKey(keyCreation);
  return {
    key: result.key,
    name: result.name ? result.name : undefined,
    description: result.description ? result.description : undefined,
    uid: result.uid,
    actions: result.actions,
    indexes: result.indexes,
    expiresAt: result.expiresAt,
    createdAt: result.createdAt,
    updatedAt: result.updatedAt,
  };
};

export const updateKey = async (
  keyOrUid: string,
  options: Partial<NewKeyParams>,
): Promise<MeiliSearchKey> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const result = await client.updateKey(keyOrUid, options);

  return {
    key: result.key,
    name: result.name ? result.name : undefined,
    description: result.description ? result.description : undefined,
    uid: result.uid,
    actions: result.actions,
    indexes: result.indexes,
    expiresAt: result.expiresAt,
    createdAt: result.createdAt,
    updatedAt: result.updatedAt,
  };
};

export const deleteKey = async (keyOrUid: string): Promise<void> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  return await client.deleteKey(keyOrUid);
};

// Stats
export const getStats = async (): Promise<MeiliSearchStats> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const stats = await client.getStats();
  const indexes = await client.getIndexes();
  const indexNames = indexes.results.map((index) => index.uid);

  let totalDocuments = 0;
  for (const index of indexNames) {
    const indexdoccount = stats.indexes[index]?.numberOfDocuments;
    totalDocuments += indexdoccount || 0;
  }

  return {
    databaseSize: {
      sizeInBytes: stats.databaseSize,
      numberOfDocuments: totalDocuments,
    },
    lastUpdate: stats.lastUpdate,
    indexes: stats.indexes,
  };
};

// Health
export const getHealth = async (): Promise<MeiliSearchHealth> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const health = await client.health();
  const version = await client.getVersion();
  return {
    ...health,
    version: version.pkgVersion,
  };
};

// Tasks
export const getTasks = async (
  options: PaginationParams = {},
): Promise<{ results: MeiliSearchTask[] }> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  // convert paginationparams to TasksQuery
  const tasksQuery: TasksQuery = {
    limit: options.limit,
    from: options.offset,
  };
  const res = await client.getTasks(tasksQuery);
  const results = res.results.map((task) => ({
    uid: task.uid,
    indexUid: task.indexUid,
    status: task.status,
    type: task.type,
    errorCode: task.error?.code,
    errorMessage: task.error?.message,
    duration: task.duration,
    enqueuedAt: task.enqueuedAt,
    startedAt: task.startedAt,
    finishedAt: task.finishedAt,
    details: task.details,
  }));
  return {
    results: results,
  };
};

export const getTask = async (taskUid: number): Promise<MeiliSearchTask> => {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");
  const result = await client.getTask(taskUid);
  return {
    uid: result.uid,
    indexUid: result.indexUid,
    status: result.status,
    type: result.type,
    error: {
      code: result.error?.code,
      message: result.error?.message,
      type: result.error?.type,
      link: result.error?.link,
    },
    duration: result.duration,
    enqueuedAt: result.enqueuedAt,
    startedAt: result.startedAt,
    finishedAt: result.finishedAt,
    details: result.details,
  };
};
