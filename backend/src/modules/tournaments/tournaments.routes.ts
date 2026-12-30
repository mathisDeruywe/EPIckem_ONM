import { Role, TournamentFormat, TournamentStatus } from "@prisma/client";
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate, requireRoles } from "../auth/rbac.middleware.js";
import { TournamentsService } from "./tournaments.service.js";

const idParamSchema = z.object({ id: z.string().uuid() });

const createTournamentSchema = z.object({
  gameId: z.string().uuid(),
  name: z.string().min(2).max(120),
  format: z.nativeEnum(TournamentFormat).optional(),
  bestOf: z.number().int().min(1).max(9).optional(),
  maxPlayers: z.number().int().min(2).max(512).optional(),
  startsAt: z.string().datetime().optional(),
});

const statusSchema = z.object({
  status: z.nativeEnum(TournamentStatus),
});

export async function tournamentsRoutes(app: FastifyInstance) {
  app.get("/", { schema: { tags: ["Tournaments"] } }, async (_req, reply) => {
    const tournaments = await TournamentsService.list();
    return reply.status(200).send({ tournaments });
  });

  app.get("/:id", { schema: { tags: ["Tournaments"] } }, async (req, reply) => {
    const { id } = idParamSchema.parse(req.params);
    const tournament = await TournamentsService.getById(id);
    return reply.status(200).send({ tournament });
  });

  app.post(
    "/",
    { preHandler: [authenticate, requireRoles(Role.ADMIN)], schema: { tags: ["Tournaments"] } },
    async (req, reply) => {
      const body = createTournamentSchema.parse(req.body);
      const tournament = await TournamentsService.create(req.user.sub, body, req.ip);
      return reply.status(201).send({ tournament });
    },
  );

  app.patch(
    "/:id/status",
    { preHandler: [authenticate, requireRoles(Role.ADMIN)], schema: { tags: ["Tournaments"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const { status } = statusSchema.parse(req.body);
      const tournament = await TournamentsService.updateStatus(req.user.sub, id, status, req.ip);
      return reply.status(200).send({ tournament });
    },
  );

  app.post(
    "/:id/register",
    { preHandler: [authenticate, requireRoles(Role.ADMIN, Role.PLAYER)], schema: { tags: ["Tournaments"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const participant = await TournamentsService.registerUser(id, req.user.sub);
      return reply.status(201).send({ participant });
    },
  );

  app.post(
    "/:id/check-in",
    { preHandler: [authenticate, requireRoles(Role.ADMIN, Role.PLAYER)], schema: { tags: ["Tournaments"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const participant = await TournamentsService.checkIn(id, req.user.sub);
      return reply.status(200).send({ participant });
    },
  );

  app.post(
    "/:id/generate-bracket",
    { preHandler: [authenticate, requireRoles(Role.ADMIN)], schema: { tags: ["Tournaments"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const tournament = await TournamentsService.generateSingleElimBracket(req.user.sub, id, req.ip);
      return reply.status(200).send({ tournament });
    },
  );
}