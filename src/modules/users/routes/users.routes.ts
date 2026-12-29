import { Router } from "express";
import { UserRole } from "../../../generated/prisma/enums.js";
import {
  protectRoute,
  restrictTo,
} from "../../../shared/middleware/auth.middleware.js";
import {
  validateBody,
  validateParam,
  validateQueries,
} from "../../../shared/middleware/validate.js";
import {
  changePasswordController,
  deactivateMeController,
  getMeController,
  getUserByIdAdminController,
  listUsersAdminController,
  updateMeController,
  updateUserStatusAdminController,
} from "../controllers/users.controller.js";
import {
  ChangePasswordSchema,
  ListUsersQuerySchema,
  UpdateMeSchema,
  UpdateUserStatusSchema,
  UserIdParamSchema,
} from "../dto/users.dto.js";

const usersRouter = Router();

// All /users routes require authentication
usersRouter.use(protectRoute);

// Self-service routes
usersRouter.get("/me", getMeController);
usersRouter.patch("/me", validateBody(UpdateMeSchema), updateMeController);
usersRouter.patch(
  "/me/password",
  validateBody(ChangePasswordSchema),
  changePasswordController,
);
usersRouter.patch("/me/deactivate", deactivateMeController);

// Admin-only routes
usersRouter.get(
  "/:id",
  restrictTo(UserRole.ADMIN),
  validateParam(UserIdParamSchema),
  getUserByIdAdminController,
);
usersRouter.get(
  "/",
  restrictTo(UserRole.ADMIN),
  validateQueries(ListUsersQuerySchema),
  listUsersAdminController,
);
usersRouter.patch(
  "/:id/status",
  restrictTo(UserRole.ADMIN),
  validateParam(UserIdParamSchema),
  validateBody(UpdateUserStatusSchema),
  updateUserStatusAdminController,
);

export { usersRouter };
