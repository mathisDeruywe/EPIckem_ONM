import { FastifyInstance } from "fastify";
import { z } from "zod";
import { env } from "../../config/env.js";
import { AuthService } from "./auth.service.js";
import { authenticate } from "./rbac.middleware.js";

const registerSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_-]+$/),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  identifier: z.string().min(1),
  password: z.string().min(1),
});

const REFRESH_COOKIE_NAME = "epickem_refresh_token";

function setRefreshCookie(reply: { setCookie: Function }, token: string) {
  reply.setCookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.NODE_ENV === "production",
    path: "/api/v1/auth",
  });
}

export async function authRoutes(app: FastifyInstance) {
  app.post(
    "/register",
    {
      schema: {
        tags: ["Auth"],
        summary: "Register a new user (defaults to SPECTATOR role)",
      },
    },
    async (request, reply) => {
      const body = registerSchema.parse(request.body);
      const result = await AuthService.register(app, body, request.ip);
      setRefreshCookie(reply, result.refreshToken);

      return reply.status(201).send({
        user: result.user,
        accessToken: result.accessToken,
      });
    },
  );

  app.post(
    "/login",
    {
      schema: {
        tags: ["Auth"],
        summary: "Authenticate with email or username and password",
      },
    },
    async (request, reply) => {
      const body = loginSchema.parse(request.body);
      const result = await AuthService.login(app, body, request.ip);
      setRefreshCookie(reply, result.refreshToken);

      return reply.status(200).send({
        user: result.user,
        accessToken: result.accessToken,
      });
    },
  );

  app.post(
    "/refresh",
    {
      schema: {
        tags: ["Auth"],
        summary: "Rotate refresh token and issue a new access token",
      },
    },
    async (request, reply) => {
      const cookieToken = request.cookies?.[REFRESH_COOKIE_NAME];
      const bodyToken =
        typeof request.body === "object" && request.body !== null
          ? (request.body as { refreshToken?: string }).refreshToken
          : undefined;

      const result = await AuthService.refresh(app, cookieToken ?? bodyToken ?? "");
      setRefreshCookie(reply, result.refreshToken);

      return reply.status(200).send({
        user: result.user,
        accessToken: result.accessToken,
      });
    },
  );

  app.post(
    "/logout",
    {
      schema: {
        tags: ["Auth"],
        summary: "Revoke current refresh token",
      },
    },
    async (request, reply) => {
      const cookieToken = request.cookies?.[REFRESH_COOKIE_NAME];
      const bodyToken =
        typeof request.body === "object" && request.body !== null
          ? (request.body as { refreshToken?: string }).refreshToken
          : undefined;

      await AuthService.logout(cookieToken ?? bodyToken);
      reply.clearCookie(REFRESH_COOKIE_NAME, { path: "/api/v1/auth" });

      return reply.status(200).send({ ok: true });
    },
  );

  app.get(
    "/me",
    {
      preHandler: [authenticate],
      schema: {
        tags: ["Auth"],
        summary: "Return authenticated user profile",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const user = await AuthService.getMe(request.user.sub);
      return reply.status(200).send({ user });
    },
  );
}