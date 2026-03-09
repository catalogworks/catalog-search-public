import { getKeys } from "$lib/services/meilisearch";
import type { MeiliSearchKey } from "$lib/types";
import { writable } from "svelte/store";

export const keys = writable<MeiliSearchKey[]>([]);
export const keysLoading = writable<boolean>(false);
export const keysError = writable<Error | null>(null);

export const refreshKeys = async (): Promise<void> => {
  keysLoading.set(true);
  keysError.set(null);

  try {
    const result = await getKeys();
    keys.set(result.results || []);
  } catch (error) {
    keysError.set(error as Error);
    console.error("Error fetching keys", error);
  } finally {
    keysLoading.set(false);
  }
};
