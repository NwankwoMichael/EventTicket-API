import type { Request } from "express";
import { NotFoundError } from "./httpErrors.js";

export const catchAllErrorsController = (req: Request) => {
  throw new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`);
};
