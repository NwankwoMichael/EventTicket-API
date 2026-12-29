import cors from "cors";
import express from "express";
import helmet from "helmet";
import { eventTicketSystemRouter } from "./shared/eventTicketRouters/eventTicketSystemRouter.js";
import { env } from "./shared/config/env.js";
import { globalErrorHandler } from "./shared/middleware/globalErrorHandler.js";
import { eventTicketDocsRouter } from "./shared/eventTicketRouters/eventTicketDocsRouter.js";
import { catchAllErrorsController } from "./shared/errors/catchAllErrorsController.js";
import { eventTicketAPIsRouter } from "./shared/eventTicketRouters/eventTicketAPIRouter.js";

export function createApp() {
  const app = express();

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", "'unsafe-inline'"],
          styleSrc: ["'self'", "'unsafe-inline'", "https:"],
          imgSrc: ["'self'", "data:", "https:"],
          upgradeInsecureRequests: null,
        },
      },
    }),
  );

  const allowedOrigins = env.CORS_ORIGIN.split(",").map((origin) =>
    origin.trim(),
  );

  app.use(
    cors({
      origin: env.CORS_ORIGIN === "*" ? "*" : allowedOrigins,
      credentials: env.CORS_ORIGIN !== "*",
    }),
  );

  app.use(express.json({ limit: "1mb" }));
  app.use(express.urlencoded({ extended: true }));

  //   System Health Routes
  app.use("/eventticket/v1/system/health", eventTicketSystemRouter);

  // API Router
  app.use("/eventticket/v1", eventTicketAPIsRouter);

  // OpenAPI JSON & Swagger UI Routes
  app.use("/eventticket/v1", eventTicketDocsRouter);

  //   404 Catch-Al
  app.use(catchAllErrorsController);

  //   Global Error Handler
  app.use(globalErrorHandler);

  return app;
}
