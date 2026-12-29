import type { Request, Response, NextFunction } from "express";
import type { UserRole } from "../../generated/prisma/enums.js";
import { findUserByIdDB } from "../../modules/users/repository/users.repository.js";
import {
  AuthenticationError,
  AuthorizationError,
} from "../errors/httpErrors.js";
import { catchAsync } from "../utils/catchAsync.js";
import { verifyAccessToken } from "../utils/jwt.js";

export const protectRoute = catchAsync(
  async (req: Request, _res: Response, next: NextFunction) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw new AuthenticationError(
        "Missing or malformed Authorization header",
      );
    }

    const token = authHeader?.slice(7).trim();
    if (!token) {
      throw new AuthenticationError("Access token is missing");
    }

    const decoded = verifyAccessToken(token);
    const user = await findUserByIdDB(decoded.userId);

    if (!user) {
      throw new AuthenticationError(
        "User belonging to this token no longer exists",
      );
    }

    if (user?.status !== "ACTIVE") {
      throw new AuthorizationError(
        `Account is ${user?.status.toLowerCase()}. Access denied.`,
      );
    }

    req.currentUser = {
      id: user?.id,
      email: user?.email,
      fullName: user?.fullName,
      role: user?.role,
      status: user?.status,
    };

    next();
  },
);

export function restrictTo(...allowedRoles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.currentUser) {
      throw new AuthenticationError("Authentication required");
    }

    if (!allowedRoles.includes(req.currentUser.role)) {
      throw new AuthorizationError(
        "You do not have permission to perform this action",
      );
    }

    next();
  };
}
