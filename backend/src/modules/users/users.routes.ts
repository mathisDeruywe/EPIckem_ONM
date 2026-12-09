import { AuditAction, Role } from "@prisma/client";
import { FastifyInstance } from "fastify";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../plugins/error-handler.js";
import { AuditService } from "../audit/audit.service.js";
import { authenticate, requireRoles } from "../auth/rbac.middleware.js";

const idParamSchema = z.object({
  id: z.string().uuid(),
});

const updateRoleSchema = z.object({
  role: z.nativeEnum(Role),
});

export async function usersRoutes(app: FastifyInstance) {
  app.get(
    "/",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Users"],
        summary: "List users (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (_request, reply) => {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          username: true,
          role: true,
          isActive: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      });

      return reply.status(200).send({ users });
    },
  );

  app.patch(
    "/:id/role",
    {
      preHandler: [authenticate, requireRoles(Role.ADMIN)],
      schema: {
        tags: ["Users"],
        summary: "Update a user's role (ADMIN only)",
        security: [{ bearerAuth: [] }],
      },
    },
    async (request, reply) => {
      const { id } = idParamSchema.parse(request.params);
      const { role } = updateRoleSchema.parse(request.body);

      const existing = await prisma.user.findUnique({ where: { id } });
      if (!existing) {
        throw new AppError("User not found", 404, "NOT_FOUND");
      }

      const updated = await prisma.$transaction(async (tx) => {
        const user = await tx.user.update({
          where: { id },
          data: { role },
          select: {
            id: true,
            email: true,
            username: true,
            role: true,
            isActive: true,
            createdAt: true,
          },
        });

        await AuditService.record(
          {
            actorId: request.user.sub,
            action: AuditAction.USER_ROLE_UPDATED,
            targetType: "User",
            targetId: user.id,
            metadata: { previousRole: existing.role, nextRole: role },
            ipAddress: request.ip,
          },
          tx,
        );

        return user;
      });

      return reply.status(200).send({ user: updated });
    },
  );
}