// src/lib/services/experimental.ts
import { getClient } from "./meilisearch";

/**
 * Interface for experimental features object
 */
export interface ExperimentalFeatures {
  metrics: boolean;
  logsRoute: boolean;
  containsFilter: boolean;
  editDocumentsByFunction: boolean;
  network: boolean;
}

/**
 * Descriptions for each experimental feature
 */
export const FEATURE_DESCRIPTIONS: Record<keyof ExperimentalFeatures, string> =
  {
    metrics:
      "Enables collection of instance-level metrics accessible through an HTTP API",
    logsRoute: "Allows interaction with logs via the API routes",
    containsFilter:
      'Adds support for the "contains" filter in your search queries',
    editDocumentsByFunction:
      "Enables editing documents using JavaScript functions",
    network: "Enables networking features for advanced deployments",
  };

/**
 * Get all experimental features and their current state
 */
export async function getExperimentalFeatures(): Promise<ExperimentalFeatures> {
  try {
    const client = getClient();
    if (!client) throw new Error("MeiliSearch client not initialized");

    const response = await fetch(
      `${client.config.host}/experimental-features`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${client.config.apiKey}`,
        },
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        error.message || `Error: ${response.status} ${response.statusText}`,
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch experimental features:", error);
    throw error;
  }
}

/**
 * Update experimental features
 * @param features Object containing feature updates (only include features you want to change)
 */
export async function updateExperimentalFeatures(
  features: Partial<ExperimentalFeatures>,
): Promise<ExperimentalFeatures> {
  try {
    const client = getClient();
    if (!client) throw new Error("MeiliSearch client not initialized");

    const response = await fetch(
      `${client.config.host}/experimental-features`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${client.config.apiKey}`,
        },
        body: JSON.stringify(features),
      },
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(
        error.message || `Error: ${response.status} ${response.statusText}`,
      );
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to update experimental features:", error);
    throw error;
  }
}

/**
 * Toggle a single experimental feature
 * @param feature Feature name
 * @param enabled Whether to enable or disable the feature
 */
export async function toggleExperimentalFeature(
  feature: keyof ExperimentalFeatures,
  enabled: boolean,
): Promise<ExperimentalFeatures> {
  const update = { [feature]: enabled } as Partial<ExperimentalFeatures>;
  return updateExperimentalFeatures(update);
}
