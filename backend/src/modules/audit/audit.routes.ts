import { Role } from "@prisma/client";
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { authenticate, requireRoles } from "../auth/rbac.middleware.js";

const querySchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export async function auditRoutes(app: FastifyInstance) {
  app.get(
    "/",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Audit"],
        summary: "List sensitive action audit logs (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { limit } = querySchema.parse(request.query);
      const logs = await prisma.auditLog.findMany({
        take: limit,
        orderBy: { createdAt: "desc" },
        include: {
          actor: {
            select: {
              id: true,
              username: true,
              role: true,
            },
          },
        },
      });

      return reply.status(200).send({ logs });
    },
  );
}