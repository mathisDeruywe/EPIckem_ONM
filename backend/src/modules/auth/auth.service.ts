import crypto from "node:crypto";
import { AuditAction, Role } from "@prisma/client";
import argon2 from "argon2";
import { FastifyInstance } from "fastify";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../plugins/error-handler.js";
import { AuditService } from "../audit/audit.service.js";

function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

function getRefreshExpirationDate(): Date {
  const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
  return new Date(Date.now() + sevenDaysMs);
}

export class AuthService {
  static async register(
    app: FastifyInstance,
    input: { email: string; username: string; password: string },
    ipAddress?: string,
  ) {
    const email = input.email.trim().toLowerCase();
    const username = input.username.trim();

    const existing = await prisma.user.findFirst({
      where: { OR: [{ email }, { username }] },
      select: { id: true },
    });

    if (existing) {
      throw new AppError("Email or username already in use", 409, "CONFLICT");
    }

    const passwordHash = await argon2.hash(input.password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          username,
          passwordHash,
          role: Role.SPECTATOR,
        },
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          createdAt: true,
        },
      });

      await AuditService.record(
        {
          actorId: created.id,
          action: AuditAction.USER_REGISTERED,
          targetType: "User",
          targetId: created.id,
          metadata: { role: created.role },
          ipAddress,
        },
        tx,
      );

      return created;
    });

    const tokens = await this.issueTokens(app, user);
    return { user, ...tokens };
  }

  static async login(
    app: FastifyInstance,
    input: { identifier: string; password: string },
    ipAddress?: string,
  ) {
    const identifier = input.identifier.trim().toLowerCase();

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ email: identifier }, { username: input.identifier.trim() }],
      },
    });

    if (!user || !user.isActive) {
      await AuditService.record({
        actorId: user?.id ?? null,
        action: AuditAction.USER_LOGIN_FAILED,
        targetType: "User",
        targetId: user?.id ?? null,
        metadata: { identifier },
        ipAddress,
      });
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const valid = await argon2.verify(user.passwordHash, input.password);
    if (!valid) {
      await AuditService.record({
        actorId: user.id,
        action: AuditAction.USER_LOGIN_FAILED,
        targetType: "User",
        targetId: user.id,
        metadata: { identifier },
        ipAddress,
      });
      throw new AppError("Invalid credentials", 401, "INVALID_CREDENTIALS");
    }

    const safeUser = {
      id: user.id,
      email: user.email,
      username: user.username,
      role: user.role,
      createdAt: user.createdAt,
    };

    const tokens = await this.issueTokens(app, safeUser);
    return { user: safeUser, ...tokens };
  }

  static async refresh(app: FastifyInstance, rawRefreshToken: string) {
    if (!rawRefreshToken) {
      throw new AppError("Refresh token is required", 401, "UNAUTHORIZED");
    }

    const tokenHash = hashToken(rawRefreshToken);
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt || stored.expiresAt <= new Date() || !stored.user.isActive) {
      throw new AppError("Invalid or expired refresh token", 401, "UNAUTHORIZED");
    }

    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const safeUser = {
      id: stored.user.id,
      email: stored.user.email,
      username: stored.user.username,
      role: stored.user.role,
      createdAt: stored.user.createdAt,
    };

    const tokens = await this.issueTokens(app, safeUser);
    return { user: safeUser, ...tokens };
  }

  static async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) {
      return;
    }
    const tokenHash = hashToken(rawRefreshToken);
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  static async getMe(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        username: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user || !user.isActive) {
      throw new AppError("User not found", 404, "NOT_FOUND");
    }

    return user;
  }

  private static async issueTokens(
    app: FastifyInstance,
    user: { id: string; role: Role; username: string },
  ) {
    const accessToken = app.jwt.sign({
      sub: user.id,
      role: user.role,
      username: user.username,
    });

    const rawRefreshToken = crypto.randomBytes(48).toString("hex");
    await prisma.refreshToken.create({
      data: {
        tokenHash: hashToken(rawRefreshToken),
        userId: user.id,
        expiresAt: getRefreshExpirationDate(),
      },
    });

    return { accessToken, refreshToken: rawRefreshToken };
  }
}