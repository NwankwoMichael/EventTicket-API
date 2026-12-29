import type { Request, Response, NextFunction, RequestHandler } from "express";
import { z } from "zod";
import { UserRole, type UserStatus } from "../../generated/prisma/enums.js";

type DefaultParams = Parameters<RequestHandler>[0]["params"];
type DefaultQuery = Parameters<RequestHandler>[0]["query"];

export type AsyncRequestHandler<
  P = DefaultParams,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any,
  Locals extends Record<string, any> = Record<string, any>,
> = (
  req: Request<P, ResBody, ReqBody, ReqQuery, Locals>,
  res: Response<ResBody, Locals>,
  next: NextFunction,
) => Promise<unknown>;

export const JwtPayloadSchema = z.object({
  userId: z.uuid(),
  role: z.enum(UserRole),
});

export type JwtUserPayload = z.infer<typeof JwtPayloadSchema>;

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  status: UserStatus;
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: AuthenticatedUser;
    }
  }
}
