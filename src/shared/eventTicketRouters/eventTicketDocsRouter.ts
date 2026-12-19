import { Router, type Request, type Response } from "express";
import swaggerUi from "swagger-ui-express";
import { generateOpenAPIDocument } from "../docs/openapi.js";

const eventTicketDocsRouter = Router();

const openApiDoc = generateOpenAPIDocument();
eventTicketDocsRouter.get("/openapi.json", (_req: Request, res: Response) => {
  res.json(openApiDoc);
});

eventTicketDocsRouter.use(
  "/docs",
  swaggerUi.serve,
  swaggerUi.setup(openApiDoc),
);

export { eventTicketDocsRouter };
