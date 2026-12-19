import { z } from "zod";
import { AppError } from "./appError.js";

export class ValidationError extends AppError {
  constructor(message = "Validation failed", errors?: Record<string, unknown>) {
    super(400, message, { code: "VALIDATION_ERROR", errors });
  }
}

export class AuthenticationError extends AppError {
  constructor(
    message = "Authentication required",
    code = "AUTHENTICATION_ERROR",
  ) {
    super(401, message, { code });
  }
}

export class JWTExpiredError extends AuthenticationError {
  constructor(message = "Access token has expired") {
    super(message, "TOKEN_EXPIRED");
  }
}

export class JWTInvalidError extends AuthenticationError {
  constructor(message = "Invalid access token") {
    super(message, "TOKEN_INVALID");
  }
}

export class AuthorizationError extends AppError {
  constructor(message = "You do not have permission to perform this action") {
    super(403, message, { code: "AUTHORIZATION_ERROR" });
  }
}

export class NotFoundError extends AppError {
  constructor(message = "Resource not found") {
    super(404, message, { code: "NOT_FOUND" });
  }
}

export class ConflictError extends AppError {
  constructor(message = "Resource conflict") {
    super(409, message, { code: "CONFLICT" });
  }
}

export class DatabaseError extends AppError {
  constructor(message = "Database operation failed") {
    super(500, message, { code: "DATABASE_ERROR" });
  }
}

export function formatZodError(error: z.ZodError): ValidationError {
  const formatted: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const path = issue.path.length > 0 ? issue.path.join(".") : "_root";
    if (!formatted[path]) {
      formatted[path] = [];
    }

    formatted[path].push(issue.message);
  }

  return new ValidationError("Validation failed", formatted);
}
