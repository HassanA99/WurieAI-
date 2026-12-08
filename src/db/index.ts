import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema.ts";

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      max: 20,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 8_000,
      statement_timeout: 15_000,
      keepAlive: true,
      keepAliveInitialDelayMillis: 10_000,
      allowExitOnIdle: false,
    });

    global._postgresPool.on("error", (err) => {
      const message = String(err?.message || "");
      // Harmless remote idle socket cleanup by Cloud SQL proxy; node-postgres automatically creates a fresh client on next query.
      if (
        message.includes("Connection terminated unexpectedly") ||
        message.includes("ECONNRESET") ||
        message.includes("EPIPE") ||
        message.includes("socket closed")
      ) {
        return;
      }
      console.warn("SQL pool notice:", message);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
