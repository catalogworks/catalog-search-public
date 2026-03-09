import "./instrument";

import type { Pool } from "pg";
import { initDatabase } from "./db/postgres";
import { initializeMeilisearch } from "./search/meilisearch";
import { initialSync, setupCDC } from "./sync/cdc";
import { cleanup } from "./utils/cleanup";
import { logError, logger } from "./utils/logger";
import { sentryCapture } from "./utils/sentryCapture";
import { startupMessage } from "./utils/startupMessage";

declare global {
  var pool: Pool;
  var pollingIntervalid: Timer | null;
}

/**
 * Main event loop for the sync service
 */
const main = async () => {
  startupMessage();
  logger.info("Starting sync service");
  logger.info(`Environment: ${process.env.NODE_ENV}`);
  logger.info("Sync Mode: CDC");

  try {
    global.pool = await initDatabase();

    await initializeMeilisearch();

    await initialSync();

    logger.info("Initial sync completed");
    logger.info("Starting CDC");

    await setupCDC();
  } catch (error) {
    logError("Error starting sync service", error);
    await cleanup();
    sentryCapture(error);
    process.exit(1);
  }
};

// Handle proc terminations
process.on("SIGINT", async () => {
  logger.info("Received SIGINT");
  await cleanup();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  logger.info("Received SIGTERM");
  await cleanup();
  process.exit(0);
});

process.on("uncaughtException", async (error) => {
  logError("Uncaught Exception", error);
  await cleanup();
  sentryCapture(error);
  process.exit(1);
});

process.on("unhandledRejection", async (error) => {
  logError("Unhandled Rejection", error);
  await cleanup();
  sentryCapture(error);
  process.exit(1);
});

// Start the sync service
await main();
