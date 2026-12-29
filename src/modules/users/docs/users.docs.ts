import type { OpenAPIRegistry } from "@asteasolutions/zod-to-openapi";
import {
  ChangePasswordSchema,
  UpdateMeSchema,
  UpdateUserStatusSchema,
  UserIdParamSchema,
} from "../dto/users.dto.js";

export const registerUsersDocs = (registry: OpenAPIRegistry): void => {
  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/users/me",
    tags: ["Users"],
    summary: "Get current user profile",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "User profile" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/users/me",
    tags: ["Users"],
    summary: "Update current user account details",
    security: [{ bearerAuth: [] }],
    request: {
      body: { content: { "application/json": { schema: UpdateMeSchema } } },
    },
    responses: { 200: { description: "Updated user profile" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/users/me/password",
    tags: ["Users"],
    summary: "Change current user password",
    security: [{ bearerAuth: [] }],
    request: {
      body: {
        content: { "application/json": { schema: ChangePasswordSchema } },
      },
    },
    responses: { 200: { description: "Password changed" } },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/users/me/deactivate",
    tags: ["Users"],
    summary: "Deactive current user account",
    security: [{ bearerAuth: [] }],
    responses: { 200: { description: "Account deactivated" } },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/users",
    tags: ["Users (Admin)"],
    summary: "List all users (ADMIN only)",
    security: [{ bearerAuth: [] }],
    responses: {
      200: { description: "List of users" },
      403: { description: "Forbidden" },
    },
  });

  registry.registerPath({
    method: "get",
    path: "/eventticket/v1/users/{id}",
    tags: ["Users (Admin)"],
    summary: "Get user by ID (ADMIN only)",
    security: [{ bearerAuth: [] }],
    request: { params: UserIdParamSchema },
    responses: {
      200: { description: "User details" },
      404: { description: "Not found" },
    },
  });

  registry.registerPath({
    method: "patch",
    path: "/eventticket/v1/users/{id}/status",
    tags: ["Users (Admin)"],
    summary: "Suspend, activate, or deactivate a user account (ADMIN only)",
    security: [{ bearerAuth: [] }],
    request: {
      params: UserIdParamSchema,
      body: {
        content: { "application/json": { schema: UpdateUserStatusSchema } },
      },
    },
    responses: { 200: { description: "User status updated" } },
  });
};
