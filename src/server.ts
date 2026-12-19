import { createApp } from "./app.js";
import { env } from "./shared/config/env.js";
import { logger } from "./shared/lib/logger.js";
import { prisma } from "./shared/lib/prisma.js";
import { redis } from "./shared/lib/redis.js";

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info(
    `Swagger UI available at http://localhost:${env.PORT} [${env.NODE_ENV}]`,
  );
  logger.info(
    `Swagger UI available at http://localhost:${env.PORT}/eventticket/v1/docs`,
  );
});

async function shutdown(signal: string): Promise<void> {
  logger.info({ signal }, "Shutting down EventTicket API gracefully...");

  server.close(async () => {
    try {
      await prisma.$disconnect();
      await redis.quit();
      logger.info("Database and Redis connections closed.");
      process.exit(0);
    } catch (err) {
      logger.error({ err }, "Error during graceful shutdown");
      process.exit(1);
    }
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
