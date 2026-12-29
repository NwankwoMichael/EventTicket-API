import { Router } from "express";
import { LoginSchema, RegisterSchema } from "../dto/auth.dto.js";

import { protectRoute } from "../../../shared/middleware/auth.middleware.js";
import {
  getAuthMeController,
  loginController,
  registerController,
} from "../controllers/auth.controller.js";
import { validateBody } from "../../../shared/middleware/validate.js";

const authRouter = Router();

authRouter.post("/register", validateBody(RegisterSchema), registerController);
authRouter.post("/login", validateBody(LoginSchema), loginController);
authRouter.get("/me", protectRoute, getAuthMeController);

export { authRouter };
