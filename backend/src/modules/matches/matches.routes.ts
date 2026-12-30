import { Role } from "@prisma/client";
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { authenticate, requireRoles } from "../auth/rbac.middleware.js";
import { MatchesService } from "./matches.service.js";

const idParamSchema = z.object({ id: z.string().uuid() });

const submitRoundSchema = z.object({
  roundNumber: z.number().int().min(1).max(20),
  scoreA: z.number().int().min(0),
  scoreB: z.number().int().min(0),
  stats: z.record(z.string(), z.unknown()).optional(),
  confirm: z.boolean().optional(),
});

const disputeSchema = z.object({
  reason: z.string().min(5).max(500),
});

const resolveDisputeSchema = z.object({
  winnerUserId: z.string().uuid(),
});

export async function matchesRoutes(app: FastifyInstance) {
  app.get("/:id", { schema: { tags: ["Matches"] } }, async (req, reply) => {
    const { id } = idParamSchema.parse(req.params);
    const match = await MatchesService.getById(id);
    return reply.status(200).send({ match });
  });

  app.post(
    "/:id/rounds",
    { preHandler: [authenticate, requireRoles(Role.ADMIN, Role.PLAYER)], schema: { tags: ["Matches"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const body = submitRoundSchema.parse(req.body);
      const round = await MatchesService.submitRound(req.user.sub, req.user.role, id, body, req.ip);
      return reply.status(201).send({ round });
    },
  );

  app.post(
    "/:id/dispute",
    { preHandler: [authenticate, requireRoles(Role.PLAYER)], schema: { tags: ["Matches"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const { reason } = disputeSchema.parse(req.body);
      const match = await MatchesService.openDispute(req.user.sub, id, reason);
      return reply.status(200).send({ match });
    },
  );

  app.post(
    "/:id/resolve-dispute",
    { preHandler: [authenticate, requireRoles(Role.ADMIN)], schema: { tags: ["Matches"] } },
    async (req, reply) => {
      const { id } = idParamSchema.parse(req.params);
      const { winnerUserId } = resolveDisputeSchema.parse(req.body);
      const match = await MatchesService.resolveDispute(req.user.sub, id, winnerUserId, req.ip);
      return reply.status(200).send({ match });
    },
  );
}