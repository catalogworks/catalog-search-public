import {
  RAILWAY_API_TOKEN,
  RAILWAY_ENVIRONMENT_ID,
  RAILWAY_MEILISEARCH_SERVICE_ID,
  RAILWAY_PROJECT_ID,
} from "$env/static/private";
import { getAllSearchQueries } from "$lib/services/railway/client";
import { json } from "@sveltejs/kit";

/**
 * GET endpoint to retrieve Meilisearch search analytics
 */
export async function GET({ url }) {
  try {
    const days = Number.parseInt(url.searchParams.get("days") || "7", 10);
    const deploymentLimit = Number.parseInt(
      url.searchParams.get("deployments") || "3",
      10,
    );

    // current date at beginning of the day
    const now = new Date();

    let cutoffDate: Date;

    if (days === 1) {
      cutoffDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    } else {
      cutoffDate = new Date(now);
      cutoffDate.setDate(cutoffDate.getDate() - days);
      cutoffDate.setHours(0, 0, 0, 0); // Set to the start of the day
    }

    // Get search queries across recent deployments
    const searchStats = await getAllSearchQueries(
      RAILWAY_API_TOKEN,
      RAILWAY_PROJECT_ID,
      RAILWAY_ENVIRONMENT_ID,
      RAILWAY_MEILISEARCH_SERVICE_ID,
      deploymentLimit,
      cutoffDate.toISOString(),
      now.toISOString(),
    );

    console.log("Search stats:", searchStats);

    const filteredStats = searchStats
      .map((stat) => {
        // Filter timestamps to only include those within the date range
        const recentTimestamps = stat.timestamps.filter((ts) => {
          return new Date(ts) >= cutoffDate;
        });

        // Return updated stat with filtered timestamps and updated count
        return {
          ...stat,
          timestamps: recentTimestamps,
          count: recentTimestamps.length,
        };
      })
      .filter((stat) => stat.count > 0) // Only include queries that occurred in the date range
      .sort((a, b) => b.count - a.count); // Sort by frequency

    return json({
      totalQueries: filteredStats.reduce((sum, stat) => sum + stat.count, 0),
      uniqueQueries: filteredStats.length,
      timeRange: {
        from: cutoffDate.toISOString(),
        to: now.toISOString(),
        daysRequested: days,
        deploymentsRequested: deploymentLimit,
      },
      queries: filteredStats,
    });
  } catch (error) {
    console.error("Error retrieving Meilisearch analytics:", error);
    return json(
      { error: "Failed to retrieve analytics data" },
      { status: 500 },
    );
  }
}
