import type { MeiliSearchIndex, SearchParams } from "$lib/types";
// src/lib/services/multisearch.ts
import { getClient } from "./meilisearch";

import type { MultiSearchResponse as MSResponse } from "@catalogworks/search-utils/hits";

export interface MultiSearchResult {
  estimatedTotalHits?: number | undefined;
  indexUid: string;
  hits: MSResponse["results"][number]["hits"];
  processingTimeMs: number;
  query: string;
  totalHits?: number | undefined;
}

export interface MultiSearchResponse {
  results: MultiSearchResult[];
  processingTimeMs?: number;
}

export interface IndexSpecificFilter {
  [indexUid: string]: string;
}

/**
 * Performs a search across multiple indexes simultaneously
 */
export async function multiSearch(
  query: string,
  indexUids: string[],
  options: Omit<SearchParams, "q"> = {},
  indexSpecificFilters: IndexSpecificFilter = {},
): Promise<MultiSearchResponse> {
  const client = getClient();
  if (!client) throw new Error("MeiliSearch client not initialized");

  const requests = indexUids.map((indexUid) => {
    const baseRequest = {
      indexUid,
      q: query,
      ...options,
    };

    if (indexSpecificFilters[indexUid]) {
      return {
        ...baseRequest,
        filter: indexSpecificFilters[indexUid],
      };
    }

    return baseRequest;
  });

  // Use the multi-search endpoint
  const response = await client.multiSearch({
    queries: requests,
  });

  const computedProcessingTime = response.results.reduce(
    (acc, result) => acc + result.processingTimeMs,
    0,
  );

  return {
    results: response.results as MultiSearchResult[],
    processingTimeMs: computedProcessingTime,
  };
}

/**
 * Searches across all available indexes
 */
export async function searchAllIndexes(
  query: string,
  indexes: MeiliSearchIndex[],
  options: Omit<SearchParams, "q"> = {},
  indexSpecificFilters: IndexSpecificFilter = {},
): Promise<MultiSearchResponse> {
  if (!indexes.length) {
    return { results: [], processingTimeMs: 0 };
  }

  const indexUids = indexes.map((index) => index.uid);
  return multiSearch(query, indexUids, options, indexSpecificFilters);
}
