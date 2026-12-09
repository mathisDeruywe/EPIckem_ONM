import { Role, StatDataType } from "@prisma/client";
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate, requireRoles } from "../auth/rbac.middleware.js";
import { GamesService } from "./games.service.js";

const idParamSchema = z.object({
  id: z.string().uuid(),
});

const statParamSchema = z.object({
  id: z.string().uuid(),
  statId: z.string().uuid(),
});

const createGameSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  description: z.string().max(1000).optional(),
  category: z.string().max(60).optional(),
  isActive: z.boolean().optional(),
});

const updateGameSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  description: z.string().max(1000).nullable().optional(),
  category: z.string().max(60).nullable().optional(),
  isActive: z.boolean().optional(),
});

const createStatSchema = z.object({
  key: z.string().min(2).max(60),
  label: z.string().min(2).max(100),
  dataType: z.nativeEnum(StatDataType),
  options: z.array(z.string().min(1)).optional(),
  isPickemEligible: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

export async function gamesRoutes(app: FastifyInstance) {
  app.get(
    "/",
    {
      schema: {
        tags: ["Games"],
        summary: "List games and their configured round statistics",
      },
    },
    async (_request, reply) => {
      const games = await GamesService.listGames();
      return reply.status(200).send({ games });
    },
  );

  app.get(
    "/:id",
    {
      schema: {
        tags: ["Games"],
        summary: "Get a game by ID with its round statistics",
      },
    },
    async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      const game = await GamesService.getGameById(id);
      return reply.status(200).send({ game });
    },
  );

  app.post(
    "/",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Games"],
        summary: "Create a new game (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const body = createGameSchema.parse(request.body);
      const game = await GamesService.createGame(request.user.sub, body, request.ip);
      return reply.status(201).send({ game });
    },
  );

  app.patch(
    "/:id",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Games"],
        summary: "Update a game (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      const body = updateGameSchema.parse(request.body);
      const game = await GamesService.updateGame(request.user.sub, id, body, request.ip);
      return reply.status(200).send({ game });
    },
  );

  app.delete(
    "/:id",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Games"],
        summary: "Delete a game (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      await GamesService.deleteGame(request.user.sub, id, request.ip);
      return reply.status(204).send();
    },
  );

  app.post(
    "/:id/stats",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Games"],
        summary: "Add a round statistic definition to a game (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      const body = createStatSchema.parse(request.body);
      const stat = await GamesService.addGameStat(request.user.sub, id, body, request.ip);
      return reply.status(201).send({ stat });
    },
  );

  app.delete(
    "/:id/stats/:statId",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Games"],
        summary: "Remove a round statistic definition from a game (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { id, statId } = statParamSchema.parse(request.params);
      await GamesService.deleteGameStat(request.user.sub, id, statId, request.ip);
      return reply.status(204).send();
    },
  );
}