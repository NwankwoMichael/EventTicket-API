import { Router } from "express";
import { authRouter } from "../../modules/auth/routes/auth.routes.js";
import { usersRouter } from "../../modules/users/routes/users.routes.js";

const eventTicketAPIsRouter = Router();

eventTicketAPIsRouter.use("/auth", authRouter);
eventTicketAPIsRouter.use("/users", usersRouter);

export { eventTicketAPIsRouter };
