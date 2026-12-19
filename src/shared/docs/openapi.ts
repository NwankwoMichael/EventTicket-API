import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
  extendZodWithOpenApi,
} from "@asteasolutions/zod-to-openapi";

import { z } from "zod";
import { env } from "../config/env.js";

extendZodWithOpenApi(z);

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

export function generateOpenAPIDocument() {
  const generator = new OpenApiGeneratorV3(registry.definitions);

  return generator.generateDocument({
    openapi: "3.0.3",
    info: {
      title: "EventTicket API",
      version: env.OPENAPI_VERSION,
      description:
        "High-concurrency event ticketing and seat reservation API with ACID locking, Redis distributed locks, and BullMQ expiration workers.",
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: "Local Development Server",
      },
    ],
  });
}
