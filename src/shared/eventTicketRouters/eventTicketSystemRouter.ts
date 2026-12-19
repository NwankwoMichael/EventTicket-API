import { Router } from "express";
import { healthRouter } from "../../modules/health/routes/healthRoutes.js";

export const eventTicketSystemRouter = Router();

eventTicketSystemRouter.use(healthRouter);
