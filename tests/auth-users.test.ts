import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { UserRole, UserStatus } from "../src/generated/prisma/enums.js";
import { prisma } from "../src/shared/lib/prisma.js";
import { bullmqConnection, redis } from "../src/shared/lib/redis.js";
import { hashPassword } from "../src/shared/utils/password.js";
import { custom } from "zod";

const app = createApp();

const testEmails = [
  "customer.p2@example.com",
  "organizer.p2@example.com",
  "admin.p2@example.com",
  "blocked.admin.p2@example.com",
];

beforeAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { in: testEmails } },
  });
});

afterAll(async () => {
  await prisma.user.deleteMany({
    where: { email: { in: testEmails } },
  });
  await prisma.$disconnect();
  await bullmqConnection.quit();
  await redis.quit();
});

describe("Phase 2: Authentication, User Management & RBAC", () => {
  let customerToken = "";
  let customerId = "";
  let organizerToken = "";
  let adminToken = "";

  it("POST /auth/register -> registers a CUSTOMER (201)", async () => {
    const res = await request(app).post("/eventticket/v1/auth/register").send({
      email: " CUSTOMER.P2@example.com ",
      password: "StrongPassword123!",
      fullName: "Ada Lovelace",
      role: "CUSTOMER",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.email).toBe("customer.p2@example.com");
    expect(res.body.data.user.role).toBe("CUSTOMER");
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(typeof res.body.data.accessToken).toBe("string");

    customerToken = res.body.data.accessToken;
    customerId = res.body.data.user.id;
  });

  it("POST /auth/register -> registers an ORGANIZER (201)", async () => {
    const res = await request(app).post("/eventticket/v1/auth/register").send({
      email: "organizer.p2@example.com",
      password: "StrongPassword123!",
      fullName: "Eko Events Ltd",
      role: "ORGANIZER",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe("ORGANIZER");
    organizerToken = res.body.data.accessToken;
  });

  it("POST /auth/register -> blocks ADMIN self-registration (400)", async () => {
    const res = await request(app).post("/eventticket/v1/auth/register").send({
      email: "blocked.admin.p2@example.com",
      password: "StrongPassword123!",
      role: "ADMIN",
    });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it("POST /auth/register -> rejects duplicate email (409)", async () => {
    const res = await request(app).post("/eventticket/v1/auth/register").send({
      email: "customer.p2@example.com",
      password: "StrongPassword123!",
      role: "CUSTOMER",
    });

    expect(res.status).toBe(409);
  });

  it("POST /auth/login & GET /auth/me -> authenticates and returns current user (200)", async () => {
    const loginRes = await request(app)
      .post("/eventticket/v1/auth/login")
      .send({
        email: "customer.p2@example.com",
        password: "StrongPassword123!",
      });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.accessToken;

    const meRes = await request(app)
      .get("/eventticket/v1/auth/me")
      .set("Authorization", `Bearer ${token}`);

    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.id).toBe(customerId);
  });

  it("GET /auth/me -> rejects missing or invalid token (401)", async () => {
    const missingRes = await request(app).get("/eventticket/v1/auth/me");
    expect(missingRes.status).toBe(401);

    const badRes = await request(app)
      .get("/eventticket/v1/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token");
    expect(badRes.status).toBe(401);
  });

  it("PATCH /users/me & PATCH /users/me/password -> updates profile and password", async () => {
    const profileRes = await request(app)
      .patch("/eventticket/v1/users/me")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ fullName: "Ada Byron" });

    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.user.fullName).toBe("Ada Byron");

    const passRes = await request(app)
      .patch("/eventticket/v1/users/me/password")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({
        currentPassword: "StrongPassword123!",
        newPassword: "NewStrongPassword456!",
      });

    expect(passRes.status).toBe(200);
  });

  it("RBAC & Account Suspension -> enforces ADMIN-only endpoints and blocks suspended users (403)", async () => {
    // Customer & Organizer cannot access admin user list
    const custForbidden = await request(app)
      .get("/eventticket/v1/users")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(custForbidden.status).toBe(403);

    // Seed platform ADMIN directly in DB (never via public registration)
    const passwordHash = await hashPassword("AdminPassword123!");
    await prisma.user.create({
      data: {
        email: "admin.p2@example.com",
        passwordHash,
        fullName: "Platform Admin",
        role: UserRole.ADMIN,
        status: UserStatus.ACTIVE,
      },
    });

    const adminLogin = await request(app)
      .post("/eventticket/v1/auth/login")
      .send({
        email: "admin.p2@example.com",
        password: "AdminPassword123!",
      });
    adminToken = adminLogin.body.data.accessToken;

    //   Admin lists users
    const listRes = await request(app)
      .get("/eventticket/v1/users")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.count).toBeGreaterThanOrEqual(3);

    // Admin suspend customer
    const suspendRes = await request(app)
      .patch(`/eventticket/v1/users/${customerId}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: UserStatus.SUSPENDED });
    expect(suspendRes.status).toBe(200);
    expect(suspendRes.body.data.user.status).toBe("SUSPENDED");

    // Suspended customer's existing JWT is immediately rejected (403)
    const suspendedMe = await request(app)
      .get("/eventticket/v1/auth/me")
      .set("Authorization", `Bearer ${customerToken}`);
    expect(suspendedMe.status).toBe(403);

    // Suspended customer cannat log in (403)
    const suspendedLogin = await request(app)
      .post("/eventticket/v1/auth/login")
      .send({
        email: "customer.p2@example.com",
        password: "NewStrongPassword456!",
      });
    expect(suspendedLogin.status).toBe(403);
  });

  it("POST /auth/register (Concurrency) -> allows only one account under simultaneous duplicate registrations", async () => {
    const payload = {
      email: "concurrent.p2@example.com",
      password: "StrongPassword123!",
      fullName: "Race Condition Tester",
      role: "CUSTOMER",
    };

    const [resA, resB] = await Promise.all([
      request(app).post("/eventticket/v1/auth/register").send(payload),
      request(app).post("/eventticket/v1/auth/register").send(payload),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    console.log(resA.body);
    expect(statuses).toEqual([201, 409]);

    const count = await prisma.user.count({
      where: { email: "concurrent.p2@example.com" },
    });
    expect(count).toBe(1);
  });

  it("Admin Self-Protection -> prevents ADMIN from deactivating or suspending their own account (403)", async () => {
    const adminUser = await prisma.user.findUniqueOrThrow({
      where: { email: "admin.p2@example.com" },
    });

    // Attempt 1: Self-deactivation via /users/me/deactivate
    const selfDeactivateRes = await request(app)
      .patch("/eventticket/v1/users/me/deactivate")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(selfDeactivateRes.status).toBe(403);

    // Attempt 2: Self-suspension via /users/:id/status
    const selfStatusRes = await request(app)
      .patch(`/eventticket/v1/users/${adminUser.id}/status`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ status: UserStatus.SUSPENDED });
    expect(selfStatusRes.status).toBe(403);
  });
});
