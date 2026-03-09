import { derived, writable } from "svelte/store";

import { getIndexes } from "$lib/services/meilisearch";
import type { MeiliSearchIndex } from "$lib/types";

export const indexes = writable<MeiliSearchIndex[]>([]);
export const indexesLoading = writable<boolean>(false);
export const indexesError = writable<Error | null>(null);

export const refreshIndexes = async (): Promise<void> => {
  indexesLoading.set(true);
  indexesError.set(null);

  try {
    const result = await getIndexes();
    indexes.set(result.results || []);
  } catch (error) {
    indexesError.set(error as Error);
    console.error("Error fetching indexes", error);
  } finally {
    indexesLoading.set(false);
  }
};

export const indexNames = derived(indexes, ($indexes) =>
  $indexes.map((index) => index.uid),
);
