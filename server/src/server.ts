import { createApp } from "./app";
import { initDatabase } from "./infrastructure/database/init-database";
import { connectDatabase, pool } from "./shared/config/db.config";
import { env } from "./shared/config/env";
import { connectRedis, disconnectRedis } from "./shared/config/redis.config";

const app = createApp();

const server = await startServer();

/**
 * Connects to PostgreSQL and Redis, ensures tables exist, and starts HTTP server.
 */
async function startServer() {
  await connectDatabase();
  await initDatabase(pool);
  await connectRedis();
  return app.listen(env.PORT, () => {
    console.log(`Server running in ${env.NODE_ENV} mode on port ${env.PORT}`);
  });
}

const shutdown = (signal: string): void => {
  console.log(`${signal} received. Shutting down server...`);
  server.close(async (err) => {
    if (err) {
      console.error("Error while closing server:", err);
      process.exit(1);
    }
    await Promise.all([pool.end(), disconnectRedis()]);
    process.exit(0);
  });
};

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
