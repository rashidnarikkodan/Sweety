import Redis from "ioredis";
import { env } from "./env";

export const redisClient = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  maxRetriesPerRequest: 3,
});

redisClient.on("error", (error) => {
  console.error("Unexpected Redis client error:", error);
});

export async function connectRedis(): Promise<void> {
  try {
    if (redisClient.status === "wait") {
      await redisClient.connect();
    }
    await redisClient.ping();
    console.log("Redis connected successfully");
  } catch (error) {
    console.error("Redis connection failed:", error);
    throw error;
  }
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient.status === "end" || redisClient.status === "wait") {
    return;
  }
  await redisClient.quit();
}
