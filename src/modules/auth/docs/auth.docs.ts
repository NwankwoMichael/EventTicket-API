import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import { LoginSchema, RegisterSchema } from "../dto/auth.dto.js";

export const registerAuthDocs = (registry: OpenAPIRegistry): void => {
  registry.registerPath({
    method: "post",
    path: "/eventticket/v1/auth/register",
    tags: ["Auth"],
    summary: "Register a new CUSTOMER or ORGANIZER account",
    request: {
      body: {
        content: {
          "application/json": { schema: RegisterSchema },
        },
      },
    },

    responses: {
      201: { description: "Account created successfully" },
      400: { description: "Validation error" },
      409: { description: "Email already registered" },
    },
  });

  registry.registerPath({
    method: "post",
    path: "/eventticket/v1/auth/login",
    tags: ["Auth"],
    summary: "Authenticate and receive a JWT access token",
    request: {
      body: {
        content: {
          "application/json": { schema: LoginSchema },
        },
      },
    },
    responses: {
      200: { description: "Authenticated successfully" },
      401: { description: "Invalid credentials" },
      403: { description: "Account suspended or deactivated" },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/auth/me",
    tags: ["Auth"],
    summary: "Get currently authenticated user",
    security: [{ bearerAuth: [] }],
    responses: {
      200: { description: "Current authenticated user profile" },
      401: { description: "Unauthorized" },
    },
  });
};
