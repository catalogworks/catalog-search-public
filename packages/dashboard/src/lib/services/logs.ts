// src/lib/services/logs.ts
import { getClient } from "./meilisearch";

/**
 * Log level types that can be customized
 */
export type LogType =
  | "milli"
  | "index_scheduler"
  | "actix_web"
  | "http"
  | "meilisearch"
  | "mini_dashboard"
  | "actix_server";

/**
 * Available log levels
 */
export type LogLevel =
  | "off"
  | "error"
  | "warn"
  | "info"
  | "debug"
  | "trace"
  | "silent";

/**
 * Output mode for log streaming
 */
export type LogMode = "human" | "json";

/**
 * Interface for log settings
 */
export interface LogSettings {
  [key: string]: LogLevel;
}

/**
 * Default log settings
 */
export const DEFAULT_LOG_SETTINGS: LogSettings = {
  milli: "info",
  index_scheduler: "info",
  actix_web: "info",
  http: "info",
  meilisearch: "info",
};

/**
 * Available log types with descriptions
 */
export const LOG_TYPES: {
  value: LogType;
  label: string;
  description: string;
}[] = [
  { value: "milli", label: "Milli", description: "Core indexing engine" },
  {
    value: "index_scheduler",
    label: "Index Scheduler",
    description: "Task scheduling and processing",
  },
  {
    value: "actix_web",
    label: "Actix Web",
    description: "Web server framework",
  },
  { value: "http", label: "HTTP", description: "HTTP requests and responses" },
  {
    value: "meilisearch",
    label: "MeiliSearch",
    description: "General MeiliSearch operations",
  },
  {
    value: "mini_dashboard",
    label: "Mini Dashboard",
    description: "Built-in web dashboard",
  },
  {
    value: "actix_server",
    label: "Actix Server",
    description: "Server infrastructure",
  },
];

/**
 * Available log levels with descriptions
 */
export const LOG_LEVELS: {
  value: LogLevel;
  label: string;
  description: string;
}[] = [
  { value: "off", label: "Off", description: "Disable logging completely" },
  { value: "error", label: "Error", description: "Error-level messages only" },
  { value: "warn", label: "Warning", description: "Warnings and errors" },
  {
    value: "info",
    label: "Info",
    description: "Informational messages (default)",
  },
  {
    value: "debug",
    label: "Debug",
    description: "Detailed information for debugging",
  },
  { value: "trace", label: "Trace", description: "Very detailed information" },
];

/**
 * Output modes with descriptions
 */
export const LOG_MODES: {
  value: LogMode;
  label: string;
  description: string;
}[] = [
  {
    value: "human",
    label: "Human",
    description: "Human-readable formatted logs",
  },
  { value: "json", label: "JSON", description: "Machine-readable JSON format" },
];

/**
 * Update log settings on the MeiliSearch instance
 */
export async function updateLogSettings(
  settings: LogSettings,
): Promise<{ success: boolean; message?: string }> {
  try {
    const client = getClient();
    if (!client) throw new Error("MeiliSearch client not initialized");

    // Build target string from settings object
    const target = Object.entries(settings)
      .map(([type, level]) => `${type}=${level}`)
      .join(",");

    // Make the request directly since this isn't exposed in the JS client
    const response = await fetch(`${client.config.host}/logs/stderr`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${client.config.apiKey}`,
      },
      body: JSON.stringify({ target }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        message:
          error.message || `Error: ${response.status} ${response.statusText}`,
      };
    }

    return { success: true };
  } catch (error) {
    return {
      success: false,
      message: (error as Error).message || "Failed to update log settings",
    };
  }
}

/**
 * Get current log settings
 * Note: MeiliSearch API doesn't provide a way to retrieve current log settings,
 * so we just return the default settings or any saved settings
 */
export function getLogSettings(): LogSettings {
  if (typeof localStorage !== "undefined") {
    const savedSettings = localStorage.getItem("meilisearch-log-settings");
    if (savedSettings) {
      try {
        return JSON.parse(savedSettings);
      } catch (e) {
        console.error("Failed to parse saved log settings");
      }
    }
  }
  return DEFAULT_LOG_SETTINGS;
}

/**
 * Start a log stream
 * @param mode Output mode (human or json)
 * @param target Log targets with levels
 * @param onMessage Callback for log messages
 * @param onError Callback for errors
 * @returns Function to stop the stream
 */
export function startLogStream(
  mode: LogMode,
  target: string,
  onMessage: (message: string) => void,
  onError: (error: Error) => void,
): () => Promise<void> {
  const abortController = new AbortController();
  let isRunning = true;

  // Start the stream in an asynchronous function
  (async () => {
    try {
      const client = getClient();
      if (!client) throw new Error("MeiliSearch client not initialized");

      // Prepare the request
      const response = await fetch(`${client.config.host}/logs/stream`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${client.config.apiKey}`,
        },
        body: JSON.stringify({ mode, target }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(
          error.message || `Error: ${response.status} ${response.statusText}`,
        );
      }

      // Set up the reader for the stream
      const reader = response.body?.getReader();
      if (!reader) throw new Error("Failed to get stream reader");

      // Process the stream
      const decoder = new TextDecoder();
      while (isRunning) {
        const { done, value } = await reader.read();
        if (done) break;

        // Decode and process the chunk
        const chunk = decoder.decode(value, { stream: true });
        onMessage(chunk);
      }
    } catch (error) {
      if (error instanceof Error && error.name !== "AbortError") {
        onError(error as Error);
      }
    }
  })();

  // Return a function that stops the stream
  return async () => {
    isRunning = false;
    abortController.abort();

    try {
      // Send a DELETE request to stop the stream on the server
      const client = getClient();
      if (!client) return;

      await fetch(`${client.config.host}/logs/stream`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${client.config.apiKey}`,
        },
      });

      console.log("Log stream stopped successfully");
    } catch (error) {
      console.error("Error stopping log stream:", error);
    }
  };
}

export async function stopLogStream(): Promise<void> {
  const client = getClient();
  if (!client) return;

  try {
    await fetch(`${client.config.host}/logs/stream`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${client.config.apiKey}`,
      },
    });
    console.log("Log stream stopped successfully");
  } catch (error) {
    console.error("Error stopping log stream:", error);
  }
}
