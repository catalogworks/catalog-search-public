import { closeDatabase } from "../db/postgres";
import { logger } from "./logger";

export const cleanup = async () => {
  logger.info("Cleaning up resources");

  // stop sync
  await closeDatabase();

  logger.info("Cleanup completed");
};
