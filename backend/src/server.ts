import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import jwt from "@fastify/jwt";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import Fastify from "fastify";
import { env } from "./config/env.js";
import { prisma } from "./config/prisma.js";
import { auditRoutes } from "./modules/audit/audit.routes.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { gamesRoutes } from "./modules/games/games.routes.js";
import { matchesRoutes } from "./modules/matches/matches.routes.js";
import { tournamentsRoutes } from "./modules/tournaments/tournaments.routes.js";
import { usersRoutes } from "./modules/users/users.routes.js";
import { registerErrorHandler } from "./plugins/error-handler.js";

export async function buildServer() {
  const app = Fastify({
    logger: env.NODE_ENV !== "test",
  });

  await app.register(helmet);
  await app.register(cors, {
    origin: env.CORS_ORIGIN,
    credentials: true,
  });
  await app.register(rateLimit, {
    max: 120,
    timeWindow: "1 minute",
  });
  await app.register(cookie);
  await app.register(jwt, {
    secret: env.JWT_SECRET,
    sign: {
      expiresIn: env.JWT_EXPIRES_IN,
    },
  });

  await app.register(swagger, {
    openapi: {
      info: {
        title: "Tournament & Pick'em API",
        description: "Core backend API for tournament management, predictions, and live rankings",
        version: "0.1.0",
      },
      components: {
        securitySchemes: {
          bearerAuth: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
          },
        },
      },
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/api/docs",
  });

  await registerErrorHandler(app);

  app.get("/health", { schema: { tags: ["Health"] } }, async (_request, reply) => {
    await prisma.$queryRaw`SELECT 1`;
    return reply.status(200).send({ status: "ok" });
  });

  await app.register(authRoutes, { prefix: "/api/v1/auth" });
  await app.register(gamesRoutes, { prefix: "/api/v1/games" });
  await app.register(usersRoutes, { prefix: "/api/v1/users" });
  await app.register(auditRoutes, { prefix: "/api/v1/audit-logs" });
  await app.register(tournamentsRoutes, { prefix: "/api/v1/tournaments" });
  await app.register(matchesRoutes, { prefix: "/api/v1/matches" });

  return app;
}

async function start() {
  const app = await buildServer();
  try {
    await app.listen({ host: env.HOST, port: env.PORT });
  } catch (err) {
    app.log.error(err);
    process.exit(1);
  }
}

const isMain = process.argv[1]?.endsWith("server.ts") || process.argv[1]?.endsWith("server.js");
if (isMain) {
  start();
}