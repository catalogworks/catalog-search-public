import { writable } from "svelte/store";

import type { SearchQueryStat } from "$lib/services/railway/types";

interface AnalyticsData {
  totalQueries: number;
  uniqueQueries: number;
  timeRange: {
    from: string;
    to: string;
  };
  queries: SearchQueryStat[];
  isLoading: boolean;
  error: string | null;
}

const initialState: AnalyticsData = {
  totalQueries: 0,
  uniqueQueries: 0,
  timeRange: {
    from: "",
    to: "",
  },
  queries: [],
  isLoading: false,
  error: null,
};

const createMeilisearchAnalyticsStore = () => {
  const { subscribe, set, update } = writable<AnalyticsData>(initialState);

  return {
    subscribe,

    fetchAnalytics: async (days = 3, deployments = 3) => {
      update((state) => ({ ...state, isLoading: true, error: null }));

      try {
        const response = await fetch(
          `/api/analytics?days=${days}&deployments=${deployments}`,
        );

        if (!response.ok) {
          throw new Error("Failed to fetch analytics data");
        }

        const data = await response.json();

        set({
          totalQueries: data.totalQueries,
          uniqueQueries: data.uniqueQueries,
          timeRange: data.timeRange,
          queries: data.queries,
          isLoading: false,
          error: null,
        });
      } catch (error) {
        console.error("Error fetching Meilisearch analytics:", error);

        update((state) => ({
          ...state,
          isLoading: false,
          error: (error as Error).message,
        }));
      }
    },

    reset: () => set(initialState),
  };
};

export const meilisearchAnalytics = createMeilisearchAnalyticsStore();
