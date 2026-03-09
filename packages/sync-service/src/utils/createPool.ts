import { Pool, type PoolConfig } from "pg";
import createPostgresSubscriber from "pg-listen";
import { dbConfig } from "../config/db";

/**
 * Create a new database connection pool instance
 * @returns {Pool} A new database connection pool
 */
export const createDBPool = (): Pool => {
  const poolConfig: PoolConfig = dbConfig.url
    ? { connectionString: dbConfig.url }
    : {
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database,
        user: dbConfig.user,
        password: dbConfig.password,
      };
  if (process.env.NODE_ENV === "production") {
    poolConfig.ssl = {
      rejectUnauthorized: false,
    };
  }
  const pool = new Pool(poolConfig);
  return pool;
};

export const createPGSubscriber = () => {
  const poolConfig: PoolConfig = dbConfig.url
    ? { connectionString: dbConfig.url }
    : {
        host: dbConfig.host,
        port: dbConfig.port,
        database: dbConfig.database,
        user: dbConfig.user,
        password: dbConfig.password,
      };
  if (process.env.NODE_ENV === "production") {
    poolConfig.ssl = {
      rejectUnauthorized: false,
    };
  }
  const subscriber = createPostgresSubscriber(poolConfig);
  return subscriber;
};
