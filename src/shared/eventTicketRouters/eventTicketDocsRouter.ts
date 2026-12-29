import { Router, type Request, type Response } from "express";
import swaggerUi from "swagger-ui-express";
import { openApiDocument } from "../docs/openapi.js";

const eventTicketDocsRouter = Router();

eventTicketDocsRouter.get("/openapi.json", (_req: Request, res: Response) => {
  res.json(openApiDocument);
});

eventTicketDocsRouter.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDocument),
);

export { eventTicketDocsRouter };
