import type {
  DeploymentLogsResponse,
  DeploymentsResponse,
  GraphQLResponse,
  SearchQuery,
  SearchQueryStat,
} from "./types";

export const RAILWAY_API_ENDPOINT = "https://backboard.railway.com/graphql/v2";

export const executeRailwayQuery = async <T>(
  apiToken: string,
  query: string,
  variables: Record<string, unknown>,
): Promise<GraphQLResponse<T>> => {
  try {
    const response = await fetch(RAILWAY_API_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiToken}`,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.log("Error executing Railway query:", error);
    console.error("Error executing Railway query:", error);
    throw error;
  }
};

export const getLatestRailwayDeployments = async (
  apiToken: string,
  projectId: string,
  environmentId: string,
  serviceId: string,
  limit = 1,
): Promise<GraphQLResponse<DeploymentsResponse>> => {
  const query = /*graphql*/ `
        query getLatestDeployments($input: DeploymentListInput!, $first: Int!) {
            deployments(
                first: $first
                input: $input
            ) {
                edges {
                    node {
                        id
                        status
                        createdAt
                    }
                }
            }
        }

    `;

  const variables = {
    first: limit,
    input: {
      projectId,
      environmentId,
      serviceId,
      status: { in: ["SUCCESS", "CRASHED"] },
    },
  };

  return executeRailwayQuery<DeploymentsResponse>(apiToken, query, variables);
};

export const getDeploymentLogs = async (
  apiToken: string,
  deploymentId: string,
  startDate?: Date | string,
  endDate?: Date | string,
): Promise<GraphQLResponse<DeploymentLogsResponse>> => {
  const query = /*graphql*/ `
  query DeploymentLogs {
    deploymentLogs(deploymentId: "${deploymentId}", limit: 5000, filter: "DEBUG multi_search" ${startDate ? `, startDate: "${startDate}"` : ""} ${endDate ? `, endDate: "${endDate}"` : ""}) {
        message
        severity
        timestamp
    }
  }

`;

  const variables = {
    deploymentId,
  };

  return executeRailwayQuery<DeploymentLogsResponse>(
    apiToken,
    query,
    variables,
  );
};

function stripAnsi(text: string): string {
  // This regex matches ANSI escape codes
  // biome-ignore lint/suspicious/noControlCharactersInRegex: expected, ansi codes
  return text.replace(/\u001b\[\d+m|\u001b\[\d+;\d+m|\u001b\[0m/g, "");
}

type LogsInput = {
  message: string;
  severity: string;
  timestamp: string;
};

function extractSearchQueries(logs: LogsInput[]): SearchQuery[] {
  return logs.flatMap((log) => {
    try {
      const message = log.message;
      const queries: SearchQuery[] = [];

      // Check if this is a multi-search result
      if (
        message.includes("Multi-search") &&
        message.includes("SearchResultWithIndex")
      ) {
        // Extract each SearchResultWithIndex block
        const blocks = message.split("SearchResultWithIndex").slice(1);

        for (const block of blocks) {
          // Extract index_uid
          const indexMatch = /index_uid: "([^"]+)"/.exec(block);
          // Extract query
          const queryMatch = /query: "([^"]+)"/.exec(block);

          if (indexMatch && queryMatch) {
            const indexUid = indexMatch[1];
            const queryText = queryMatch[1];

            queries.push({
              timestamp: log.timestamp,
              query: queryText,
              indexUid,
              filters: null,
            });
          } else {
            console.log(
              "Could not extract index or query from block:",
              `${block.substring(0, 100)}...`,
            );
          }
        }
      }
      // Handle single search logs
      else if (message.includes("/search") && message.includes("query:")) {
        const queryMatch = /query: "([^"]+)"/.exec(message);
        if (queryMatch) {
          const queryText = queryMatch[1];

          // Try to extract index
          let indexUid = "unknown";
          const indexMatch = /indexes\/([^\/\s]+)\/search/.exec(message);
          if (indexMatch) {
            indexUid = indexMatch[1];
          }

          queries.push({
            timestamp: log.timestamp,
            query: queryText,
            indexUid,
            filters: null,
          });
        }
      }

      return queries;
    } catch (e) {
      console.error("Error parsing log:", e);
      return [];
    }
  });
}

/**
 * Aggregate search queries into statistics
 */
export function aggregateSearchQueries(
  queries: SearchQuery[],
): SearchQueryStat[] {
  // Group by query string
  const queryCounts: Record<string, SearchQueryStat> = {};

  for (const log of queries) {
    const queryText = log.query.toLowerCase();

    // Skip empty queries
    if (!queryText) continue;

    if (!queryCounts[queryText]) {
      queryCounts[queryText] = {
        query: queryText,
        count: 0,
        timestamps: [],
      };
    }

    queryCounts[queryText].count++;
    queryCounts[queryText].timestamps.push(log.timestamp);
  }

  // Convert to array and sort by count (most frequent first)
  return Object.values(queryCounts).sort((a, b) => b.count - a.count);
}

/**
 * Get all search queries across recent deployments
 */
export async function getAllSearchQueries(
  apiToken: string,
  projectId: string,
  environmentId: string,
  serviceId: string,
  deploymentLimit = 3,
  startDate?: Date | string,
  endDate?: Date | string,
): Promise<SearchQueryStat[]> {
  try {
    // Step 1: Get recent deployments
    const deploymentsResponse = await getLatestRailwayDeployments(
      apiToken,
      projectId,
      environmentId,
      serviceId,
      deploymentLimit,
    );

    console.log("Deployments response:", deploymentsResponse);
    console.log(
      "Deployments response data:",
      deploymentsResponse.data?.deployments.edges,
    );

    if (!deploymentsResponse.data || deploymentsResponse.errors) {
      console.error("Failed to get deployments:", deploymentsResponse.errors);
      return [];
    }

    const deployments = deploymentsResponse.data.deployments.edges.map(
      (edge) => edge.node,
    );

    // remove duplicates
    const uniqueDeployments = deployments.filter(
      (deployment, index, self) =>
        index === self.findIndex((d) => d.id === deployment.id),
    );

    if (uniqueDeployments.length === 0) {
      console.warn("No deployments found");
      return [];
    }

    // Step 2: Get logs for each deployment
    const allLogs: DeploymentLogsResponse["deploymentLogs"] = [];

    for (const deployment of uniqueDeployments) {
      const logsResponse = await getDeploymentLogs(
        apiToken,
        deployment.id,
        startDate,
        endDate,
      );

      if (logsResponse.data?.deploymentLogs) {
        allLogs.push(...logsResponse.data.deploymentLogs);
      } else if (logsResponse.errors) {
        console.error(
          `Failed to get logs for deployment ${deployment.id}:`,
          logsResponse.errors,
        );
      }
    }

    const ansiStripped = allLogs.map((log) => ({
      ...log,
      message: stripAnsi(log.message),
    }));

    // Step 3: Extract search queries from logs
    const searchQueries = extractSearchQueries(ansiStripped);

    // Step 4: Aggregate query data
    return aggregateSearchQueries(searchQueries);
  } catch (error) {
    console.error("Error getting search queries:", error);
    throw error;
  }
}
