import type { Request, Response, NextFunction } from "express";
import { prisma } from "../../../shared/lib/prisma.js";
import { sendSuccess } from "../../../shared/utils/response.js";
import { catchAsync } from "../../../shared/utils/catchAsync.js";
import { redis } from "../../../shared/lib/redis.js";
import { logger } from "../../../shared/lib/logger.js";

// Liveness Probe: Is the API process alive and responding?
export const getHealth = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction) => {
    return sendSuccess(res, {
      status: "ok",
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  },
);

// Readiness Probe: Are PostgreSQL and Redis ready to serve traffic?
export const getDBHealthStatus = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction) => {
    const start = performance.now();

    const [dbUp, redisPing] = await Promise.all([
      prisma.$queryRaw`SELECT 1`
        .then(() => true)
        .catch((err) => {
          logger.error({ err }, "PostgreSQL readiness check failed");
          return false;
        }),
      redis
        .ping()
        .then((res) => res === "PONG")
        .catch((err) => {
          logger.error({ err }, "Redis readiness check failed");
          return false;
        }),
    ]);

    const latencyMs = Number((performance.now() - start).toFixed(2));
    const isReady = dbUp && redisPing;

    if (!isReady) {
      return res.status(503).json({
        success: false,
        message: "Service dependencies unavailable",
        data: {
          status: "degraded",
          services: {
            database: dbUp ? "UP" : "DOWN",
            redis: redisPing ? "UP" : "DOWN",
          },
          latencyMs,
          timestamp: new Date().toISOString(),
        },
      });
    }

    return sendSuccess(res, {
      status: "ok",
      services: {
        database: "UP",
        redis: "UP",
      },
      latencyMs,
      timestamp: new Date().toISOString(),
    });
  },
);
