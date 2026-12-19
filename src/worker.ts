import { Worker, type Job } from "bullmq";
import { logger } from "./shared/lib/logger.js";
import { prisma } from "./shared/lib/prisma.js";
import {
  RESERVATION_EXPIRY_QUEUE,
  reservationExpiryQueue,
  type ReservationExpiryJobData,
} from "./shared/lib/queue.js";
import { bullmqConnection, redis } from "./shared/lib/redis.js";

const worker = new Worker<ReservationExpiryJobData>(
  RESERVATION_EXPIRY_QUEUE,
  async (job: Job<ReservationExpiryJobData>) => {
    logger.info(
      { jobId: job.id, data: job.data },
      "Processing reservation expiry job (Phase 1 skeleton)",
    );
  },
  {
    connection: bullmqConnection,
    concurrency: 5,
  },
);

worker.on("ready", () => {
  logger.info(`BullMQ Worker listening on queue: ${RESERVATION_EXPIRY_QUEUE}`);
});

worker.on("failed", (job, err) => {
  logger.error({ jobId: job?.id, err }, "BullMQ job failed");
});

worker.on("error", (err) => {
  logger.error({ err }, "BullMQ worker error");
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down BullMQ worker gracefully...");
  await worker.close();
  await reservationExpiryQueue.close();
  await prisma.$disconnect();
  await bullmqConnection.quit();
  await redis.quit();
  process.exit(0);
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
