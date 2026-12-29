import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { env } from "../config/env.js";
import { AppError, ConflictError, formatZodError } from "../errors/index.js";
import { logger } from "../lib/logger.js";
import { Prisma } from "../../generated/prisma/client.js";

export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  let appError: AppError;

  if (err instanceof AppError) {
    appError = err;
  } else if (err instanceof z.ZodError) {
    appError = formatZodError(err);
  } else if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    appError = new ConflictError(
      "A record with this unique value already exists",
    );
  } else if (err instanceof Error) {
    logger.error(
      { err, path: req.path, method: req.method },
      "Unhandled error",
    );
    appError = new AppError(500, err.message);
  } else {
    logger.error(
      { err, path: req.path, method: req.method },
      "Unknown non-Error thrown",
    );
    appError = new AppError(500, "Internal server error");
  }

  if (appError.statusCode >= 500) {
    logger.error(
      { err: appError, path: req.path, method: req.method },
      appError.message,
    );
  }

  const message =
    env.isProduction && appError.statusCode >= 500
      ? "Internal server error"
      : appError.message;

  res.status(appError.statusCode).json({
    success: false,
    message: message,
    ...(appError.code !== undefined ? { code: appError.code } : {}),
    ...(appError.errors !== undefined && appError.statusCode < 500
      ? { errors: appError.errors }
      : {}),
  });
}
