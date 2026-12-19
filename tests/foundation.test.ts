import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/shared/lib/prisma.js";
import { bullmqConnection, redis } from "../src/shared/lib/redis.js";

const app = createApp();

afterAll(async () => {
  await prisma.$disconnect();
  await bullmqConnection.quit();
  await redis.quit();
});

describe("Phase 1: System Foundation & Health Checks", () => {
  it("GET /eventticket/v1/system/health -> 200 OK (Liveness)", async () => {
    const res = await request(app).get("/eventticket/v1/system/health");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.status).toBe("ok");
    expect(typeof res.body.data.uptimeSeconds).toBe("number");
  });

  it("GET /eventticket/v1/system/health/db -> 200 OK (Readiness: Postgres & Redis)", async () => {
    const res = await request(app).get("/eventticket/v1/system/health/db");

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.services).toEqual({
      database: "UP",
      redis: "UP",
    });
  });

  it("GET /eventticket/v1/openapi.json -> 200 OK (OpenAPI Spec)", async () => {
    const res = await request(app).get("/eventticket/v1/openapi.json");

    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.info.title).toBe("EventTicket API");
  });

  it("GET /nonexistent-route -> 404 Not Found", async () => {
    const res = await request(app).get("/nonexistent-route");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.code).toBe("NOT_FOUND");
  });
});
