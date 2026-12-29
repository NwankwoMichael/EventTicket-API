import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

const HealthResponseSchema = z.object({
  success: z.literal(true),
  data: z.object({
    status: z.string(),
    uptimeSeconds: z.number(),
    timestamp: z.string(),
  }),
});

export const registerHealthDocs = (registry: OpenAPIRegistry): void => {
  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/system/health",
    tags: ["System Health"],
    summary: "Liveness check for API process",
    responses: {
      200: {
        description: "API process is alive",
        content: {
          "application/json": { schema: HealthResponseSchema },
        },
      },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/system/health/db",
    tags: ["System Health"],
    summary: "Readiness check for PostgreSQL and Redis connectivity",
    responses: {
      200: { description: "Database and Redis are healthy" },
      503: { description: "One or more core dependencies are unavailable" },
    },
  });
};
