import { AuditAction, MatchStatus, Prisma, Role, StatDataType } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../plugins/error-handler.js";
import { AuditService } from "../audit/audit.service.js";

function validateRoundStats(
  stats: Record<string, unknown> | undefined,
  definitions: Array<{ key: string; dataType: StatDataType; options: Prisma.JsonValue }>,
) {
  if (!stats) return undefined;

  const byKey = new Map(definitions.map((d) => [d.key, d]));
  const cleaned: Record<string, string | number | boolean> = {};

  for (const [key, value] of Object.entries(stats)) {
    const def = byKey.get(key);
    if (!def) {
      throw new AppError(`Unknown stat key for this game: ${key}`, 400, "VALIDATION_ERROR");
    }

    if (def.dataType === StatDataType.NUMBER) {
      if (typeof value !== "number" || Number.isNaN(value)) {
        throw new AppError(`Stat ${key} must be a number`, 400, "VALIDATION_ERROR");
      }
      cleaned[key] = value;
    } else if (def.dataType === StatDataType.BOOLEAN) {
      if (typeof value !== "boolean") {
        throw new AppError(`Stat ${key} must be a boolean`, 400, "VALIDATION_ERROR");
      }
      cleaned[key] = value;
    } else if (def.dataType === StatDataType.STRING) {
      if (typeof value !== "string") {
        throw new AppError(`Stat ${key} must be a string`, 400, "VALIDATION_ERROR");
      }
      cleaned[key] = value;
    } else if (def.dataType === StatDataType.SELECT) {
      const options = Array.isArray(def.options) ? def.options.map(String) : [];
      if (typeof value !== "string" || (options.length > 0 && !options.includes(value))) {
        throw new AppError(`Stat ${key} must be one of: ${options.join(", ")}`, 400, "VALIDATION_ERROR");
      }
      cleaned[key] = value;
    }
  }

  return cleaned as Prisma.InputJsonValue;
}

export class MatchesService {
  static async getById(matchId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        tournament: { include: { game: { include: { stats: true } } } },
        participantA: { include: { user: { select: { id: true, username: true } } } },
        participantB: { include: { user: { select: { id: true, username: true } } } },
        rounds: { orderBy: { roundNumber: "asc" } },
      },
    });

    if (!match) throw new AppError("Match not found", 404, "NOT_FOUND");
    return match;
  }

  static async submitRound(
    actorId: string,
    actorRole: Role,
    matchId: string,
    input: {
      roundNumber: number;
      scoreA: number;
      scoreB: number;
      stats?: Record<string, unknown>;
      confirm?: boolean;
    },
    ipAddress?: string,
  ) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        tournament: { include: { game: { include: { stats: true } } } },
        participantA: true,
        participantB: true,
      },
    });

    if (!match) throw new AppError("Match not found", 404, "NOT_FOUND");

    const isParticipant =
      match.participantA?.userId === actorId || match.participantB?.userId === actorId;
    if (actorRole !== Role.ADMIN && !isParticipant) {
      throw new AppError("Only match participants or admins can submit rounds", 403, "FORBIDDEN");
    }

    const validatedStats = validateRoundStats(input.stats, match.tournament.game.stats);

    return prisma.$transaction(async (tx) => {
      const existingRound = await tx.matchRound.findUnique({
        where: { matchId_roundNumber: { matchId, roundNumber: input.roundNumber } },
      });

      const round = await tx.matchRound.upsert({
        where: { matchId_roundNumber: { matchId, roundNumber: input.roundNumber } },
        update: {
          scoreA: input.scoreA,
          scoreB: input.scoreB,
          stats: validatedStats ?? Prisma.JsonNull,
          isConfirmed: input.confirm ?? false,
        },
        create: {
          matchId,
          roundNumber: input.roundNumber,
          scoreA: input.scoreA,
          scoreB: input.scoreB,
          stats: validatedStats ?? Prisma.JsonNull,
          isConfirmed: input.confirm ?? false,
        },
      });

      const nextStatus = existingRound && actorRole === Role.ADMIN ? MatchStatus.COMPLETED : MatchStatus.IN_PROGRESS;
      await tx.match.update({
        where: { id: matchId },
        data: { status: nextStatus },
      });

      await AuditService.record(
        {
          actorId,
          action: existingRound ? AuditAction.SCORE_CORRECTED : AuditAction.SCORE_SUBMITTED,
          targetType: "MatchRound",
          targetId: round.id,
          metadata: {
            matchId,
            roundNumber: input.roundNumber,
            scoreA: input.scoreA,
            scoreB: input.scoreB,
          },
          ipAddress,
        },
        tx,
      );

      return round;
    });
  }

  static async openDispute(actorId: string, matchId: string, reason: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { participantA: true, participantB: true },
    });
    if (!match) throw new AppError("Match not found", 404, "NOT_FOUND");

    const isParticipant =
      match.participantA?.userId === actorId || match.participantB?.userId === actorId;
    if (!isParticipant) {
      throw new AppError("Only participants can open a dispute", 403, "FORBIDDEN");
    }

    return prisma.match.update({
      where: { id: matchId },
      data: { status: MatchStatus.DISPUTED, disputeReason: reason.trim() },
    });
  }

  static async resolveDispute(actorId: string, matchId: string, winnerUserId: string, ipAddress?: string) {
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) throw new AppError("Match not found", 404, "NOT_FOUND");

    return prisma.$transaction(async (tx) => {
      const updated = await tx.match.update({
        where: { id: matchId },
        data: {
          winnerUserId,
          status: MatchStatus.COMPLETED,
          disputeReason: null,
        },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.DISPUTE_RESOLVED,
          targetType: "Match",
          targetId: matchId,
          metadata: { winnerUserId },
          ipAddress,
        },
        tx,
      );

      return updated;
    });
  }
}