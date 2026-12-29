import type { Request, Response, NextFunction } from "express";
import { UserStatus } from "../../../generated/prisma/enums.js";
import { catchAsync } from "../../../shared/utils/catchAsync.js";
import { sendSuccess } from "../../../shared/utils/response.js";
import type {
  ChangePasswordInput,
  UpdateUserStatusInput,
  ListUsersQuery,
  UpdateMeInput,
  UserIdParam,
} from "../dto/users.dto.js";
import {
  changeMyPassword,
  getUserProfile,
  listAllUsers,
  updateMyAccount,
  updateUserAccountStatus,
} from "../services/users.services.js";
import { AuthorizationError } from "../../../shared/errors/httpErrors.js";

export const getMeController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.currentUser!.id;
    const user = await getUserProfile(userId);
    return sendSuccess(res, { user });
  },
);

export const updateMeController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { fullName, email } = req.body as UpdateMeInput;
    const userId = req.currentUser!.id;
    const user = await updateMyAccount(userId, {
      ...(fullName !== undefined ? { fullName: fullName } : {}),
      ...(email !== undefined ? { email: email } : {}),
    });
    return sendSuccess(res, { user });
  },
);

export const changePasswordController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { currentPassword, newPassword } = req.body as ChangePasswordInput;
    const userId = req.currentUser!.id;
    await changeMyPassword(userId, { currentPassword, newPassword });

    return sendSuccess(res, { message: "Password updated successfully" });
  },
);

export const deactivateMeController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const userId = req.currentUser!.id;
    const status = UserStatus.DEACTIVATED;

    if (req.currentUser!.role === "ADMIN") {
      throw new AuthorizationError(
        "Administrators cannot deactivate their own account",
      );
    }

    const user = await updateUserAccountStatus(userId, status, userId);
    return sendSuccess(res, { user });
  },
);

export const listUsersAdminController = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction) => {
    const { role, status } = res.locals.query as ListUsersQuery;
    const users = await listAllUsers({
      ...(role !== undefined ? { role } : {}),
      ...(status !== undefined ? { status } : {}),
    });
    return sendSuccess(res, { users, count: users.length });
  },
);

export const getUserByIdAdminController = catchAsync(
  async (_req: Request, res: Response, _next: NextFunction) => {
    const { id } = res.locals.params as UserIdParam;
    const user = await getUserProfile(id);
    return sendSuccess(res, { user });
  },
);

export const updateUserStatusAdminController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { id } = res.locals.params as UserIdParam;
    const { status } = req.body as UpdateUserStatusInput;
    const currentUserId = req.currentUser!.id;
    const user = await updateUserAccountStatus(id, status, currentUserId);
    return sendSuccess(res, { user });
  },
);
