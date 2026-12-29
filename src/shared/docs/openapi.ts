import "./zodOpenApiInit.js";
import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { registerAuthDocs } from "../../modules/auth/docs/auth.docs.js";
import { registerHealthDocs } from "../../modules/health/docs/health.docs.js";
import { registerUsersDocs } from "../../modules/users/docs/users.docs.js";
import { env } from "../config/env.js";

export const registry = new OpenAPIRegistry();

registry.registerComponent("securitySchemes", "bearerAuth", {
  type: "http",
  scheme: "bearer",
  bearerFormat: "JWT",
});

registerHealthDocs(registry);
registerAuthDocs(registry);
registerUsersDocs(registry);

const generator = new OpenApiGeneratorV3(registry.definitions);

export const openApiDocument = generator.generateDocument({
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
