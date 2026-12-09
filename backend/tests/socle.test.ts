import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Role, StatDataType } from "@prisma/client";
import { prisma } from "../src/config/prisma.js";
import { buildServer } from "../src/server.js";

describe("Issue 1 - Core API, Auth, RBAC, Games & Audit", () => {
  let app: Awaited<ReturnType<typeof buildServer>>;
  const suffix = Date.now();
  const spectatorEmail = `spec_${suffix}@example.invalid`;
  const spectatorUser = `spec_${suffix}`;
  const adminEmail = `admin_${suffix}@example.invalid`;
  const adminUser = `admin_${suffix}`;
  const password = "StrongPassword!2026";

  beforeAll(async () => {
    app = await buildServer();
  });

  afterAll(async () => {
    await prisma.auditLog.deleteMany({
      where: {
        OR: [
          { actor: { email: { in: [spectatorEmail, adminEmail] } } },
          { metadata: { path: ["name"], equals: `Test Game ${suffix}` } },
        ],
      },
    });
    await prisma.game.deleteMany({
      where: { slug: `test-game-${suffix}` },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [spectatorEmail, adminEmail] } },
    });
    await app.close();
    await prisma.$disconnect();
  });

  it("registers a spectator, rejects bad password, and returns profile on /me", async () => {
    const reg = await app.inject({
      method: "POST",
      url: "/api/v1/auth/register",
      payload: { email: spectatorEmail, username: spectatorUser, password },
    });
    expect(reg.statusCode).toBe(201);
    const regBody = reg.json() as { accessToken: string; user: { role: string } };
    expect(regBody.user.role).toBe(Role.SPECTATOR);

    const badLogin = await app.inject({
      method: "POST",
      url: "/api/v1/auth/login",
      payload: { identifier: spectatorEmail, password: "WrongPassword!123" },
    });
    expect(badLogin.statusCode).toBe(401);

    const me = await app.inject({
      method: "GET",
      url: "/api/v1/auth/me",
      headers: { authorization: `Bearer ${regBody.accessToken}` },
    });
    expect(me.statusCode).toBe(200);
  });

  it("enforces RBAC on game creation and records audit log", async () => {
    const admin = await prisma.user.create({
      data: {
        email: adminEmail,
        username: adminUser,
        passwordHash: "unused-for-direct-token-test",
        role: Role.ADMIN,
      },
    });

    const spectatorToken = app.jwt.sign({
      sub: "spectator-id",
      role: Role.SPECTATOR,
      username: spectatorUser,
    });

    const forbiddenRes = await app.inject({
      method: "POST",
      url: "/api/v1/games",
      headers: { authorization: `Bearer ${spectatorToken}` },
      payload: { name: `Test Game ${suffix}` },
    });
    expect(forbiddenRes.statusCode).toBe(403);

    const adminToken = app.jwt.sign({
      sub: admin.id,
      role: Role.ADMIN,
      username: admin.username,
    });

    const createdRes = await app.inject({
      method: "POST",
      url: "/api/v1/games",
      headers: { authorization: `Bearer ${adminToken}` },
      payload: { name: `Test Game ${suffix}`, category: "esport" },
    });
    expect(createdRes.statusCode).toBe(201);
    const createdBody = createdRes.json() as { game: { id: string } };

    const statRes = await app.inject({
      method: "POST",
      url: `/api/v1/games/${createdBody.game.id}/stats`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        key: "kills",
        label: "Kills",
        dataType: StatDataType.NUMBER,
      },
    });
    expect(statRes.statusCode).toBe(201);

    const auditRes = await app.inject({
      method: "GET",
      url: "/api/v1/audit-logs",
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(auditRes.statusCode).toBe(200);
    const auditBody = auditRes.json() as { logs: Array<{ action: string }> };
    expect(auditBody.logs.some((l) => l.action === "GAME_CREATED")).toBe(true);
  });
});