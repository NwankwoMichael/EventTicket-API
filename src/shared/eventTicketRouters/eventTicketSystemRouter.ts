import { Router } from "express";
import { healthRouter } from "../../modules/health/routes/healthRoutes.js";

const eventTicketSystemRouter = Router();

eventTicketSystemRouter.use(healthRouter);

export { eventTicketSystemRouter };
