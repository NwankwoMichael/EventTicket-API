import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { ValidationError } from "../errors/httpErrors.js";
import { formatZodError } from "../errors/httpErrors.js";

export const validateBody =
  <T extends z.ZodType>(schema: T) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const validation = schema.safeParse(req.body);

    if (!validation.success) {
      return next(formatZodError(validation.error));
    }

    req.body = validation.data;
    next();
  };

export const validateParam =
  <T extends z.ZodType>(schema: T) =>
  (req: Request, res: Response, next: NextFunction) => {
    const validation = schema.safeParse(req.params);

    if (!validation.success) {
      return next(formatZodError(validation.error));
    }

    Object.assign(req.params, validation.data);
    res.locals.params = validation.data;
    next();
  };

export const validateQueries =
  <T extends z.ZodType>(schema: T) =>
  (req: Request, res: Response, next: NextFunction): void => {
    const validation = schema.safeParse(req.query);

    if (!validation.success) {
      return next(formatZodError(validation.error));
    }
    res.locals.query = validation.data;
    next();
  };
