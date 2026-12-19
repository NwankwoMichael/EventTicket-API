import { Router } from "express";
import { z } from "zod";
import { registry } from "../../../shared/docs/openapi.js";
import {
  getDBHealthStatus,
  getHealth,
} from "../controllers/healthControllers.js";

const healthRouter = Router();

const HealthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.string(),
    uptimeSeconds: z.number(),
    timestamp: z.string(),
    services: z.object({
      redis: z.string(),
    }),
  }),
});

registry.registerPath({
  method: "get",
  path: "/eventticket/v1/system/health",
  tags: ["System Health"],
  summary: "Check API and Redis health status",
  responses: {
    200: {
      description: "System is healthy",
      content: {
        "application/json": {
          schema: HealthResponseSchema,
        },
      },
    },
  },
});

healthRouter.get("/", getHealth);

registry.registerPath({
  method: "get",
  path: "/eventticket/v1/system/health/db",
  tags: ["System Health"],
  summary: "Check PostgreSQL database connectivity and latency",
  responses: {
    200: {
      description: "Database connection healthy",
    },
    500: {
      description: "Database connection failed",
    },
  },
});

healthRouter.get("/db", getDBHealthStatus);

export { healthRouter };
