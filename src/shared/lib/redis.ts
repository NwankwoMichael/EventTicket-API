import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "./logger.js";

// Request-time Redis client (fails dast on HTTP requests)
export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 3,
});

// Dedicated BullMQ connection (requires maxRetriesPerRequest: null)
export const bullmqConnection = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

redis.on("connect", () => {
  logger.info("Connected to Redis");
});

redis.on("error", (err: Error) => {
  logger.error({ err }, "Redis connection error");
});

bullmqConnection.on("error", (err: Error) => {
  logger.error({ err }, "Redis BullMQ connection error");
});
