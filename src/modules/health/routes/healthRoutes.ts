import { Router } from "express";
import {
  getDBHealthStatus,
  getHealth,
} from "../controllers/healthControllers.js";

const healthRouter = Router();

healthRouter.get("/", getHealth);

healthRouter.get("/db", getDBHealthStatus);

export { healthRouter };
