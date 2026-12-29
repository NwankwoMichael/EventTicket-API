import type { Request, Response, NextFunction } from "express";
import { catchAsync } from "../../../shared/utils/catchAsync.js";
import { sendSuccess } from "../../../shared/utils/response.js";
import { getUserProfile } from "../../users/services/users.services.js";
import { loginUser, registerUser } from "../services/auth,services.js";

export const registerController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { email, password, role, fullName } = req.body;
    const result = await registerUser({ email, password, role, fullName });
    return sendSuccess(res, result, 201);
  },
);

export const loginController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const { email, password } = req.body;
    const result = await loginUser({ email, password });

    return sendSuccess(res, result, 200);
  },
);

export const getAuthMeController = catchAsync(
  async (req: Request, res: Response, _next: NextFunction) => {
    const id = req.currentUser!.id;
    const user = await getUserProfile(id);
    return sendSuccess(res, { user }, 200);
  },
);
