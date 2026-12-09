import { AuditAction, Prisma, PrismaClient } from "@prisma/client";
import { prisma } from "../../config/prisma.js";

type DbClient = PrismaClient | Prisma.TransactionClient;

export interface RecordAuditInput {
  actorId?: string | null;
  action: AuditAction;
  targetType: string;
  targetId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
}

export class AuditService {
  static async record(input: RecordAuditInput, db: DbClient = prisma) {
    return db.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        action: input.action,
        targetType: input.targetType,
        targetId: input.targetId ?? null,
        metadata: input.metadata ?? Prisma.JsonNull,
        ipAddress: input.ipAddress ?? null,
      },
    });
  }
}