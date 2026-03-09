import type { DatabaseConfig } from "../types/database";

export const dbConfig: DatabaseConfig = {
  host: process.env.DB_HOST || "localhost",
  port:
    Number.parseInt(process.env.DB_PORT ? process.env.DB_PORT : "5432") || 5432,
  database: process.env.DB_NAME || "sync_service",
  user: process.env.DB_USER || "sync_service",
  password: process.env.DB_PASSWORD || "sync_service",
  schema: process.env.DB_SCHEMA || "public",
  url: process.env.DB_URL || null,
};
