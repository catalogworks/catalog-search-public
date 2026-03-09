import { MeiliSearch } from "meilisearch";
import type { MeilisearchConfig } from "../types/config";

export const meilisearchConfig: MeilisearchConfig = {
  host: process.env.MEILISEARCH_HOST || "http://localhost:7700",
  apiKey: process.env.MEILISEARCH_API_KEY || "masterKey",
};

export const meilisearchClient = new MeiliSearch({
  host: meilisearchConfig.host,
  apiKey: meilisearchConfig.apiKey,
});
