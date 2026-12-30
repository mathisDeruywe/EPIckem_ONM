import { AuditAction, ParticipantStatus, TournamentFormat, TournamentStatus } from "@prisma/client";
import { prisma } from "../../config/prisma.js";
import { AppError } from "../../plugins/error-handler.js";
import { AuditService } from "../audit/audit.service.js";

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

export class TournamentsService {
  static async list() {
    return prisma.tournament.findMany({
      include: {
        game: { select: { id: true, name: true, slug: true } },
        _count: { select: { participants: true, matches: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  static async getById(id: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id },
      include: {
        game: { include: { stats: { orderBy: { sortOrder: "asc" } } } },
        participants: {
          include: { user: { select: { id: true, username: true, role: true } } },
          orderBy: [{ seed: "asc" }, { createdAt: "asc" }],
        },
        matches: {
          include: { rounds: { orderBy: { roundNumber: "asc" } } },
          orderBy: [{ bracketSide: "asc" }, { roundNumber: "asc" }, { matchNumber: "asc" }],
        },
      },
    });

    if (!tournament) throw new AppError("Tournament not found", 404, "NOT_FOUND");
    return tournament;
  }

  static async create(
    actorId: string,
    input: {
      gameId: string;
      name: string;
      format?: TournamentFormat;
      bestOf?: number;
      maxPlayers?: number;
      startsAt?: string;
    },
    ipAddress?: string,
  ) {
    const game = await prisma.game.findUnique({ where: { id: input.gameId }, select: { id: true } });
    if (!game) throw new AppError("Game not found", 404, "NOT_FOUND");

    const baseSlug = toSlug(input.name);
    const slug = `${baseSlug}-${Date.now().toString(36)}`;

    return prisma.$transaction(async (tx) => {
      const tournament = await tx.tournament.create({
        data: {
          gameId: input.gameId,
          name: input.name.trim(),
          slug,
          format: input.format ?? TournamentFormat.SINGLE_ELIM,
          bestOf: input.bestOf ?? 3,
          maxPlayers: input.maxPlayers ?? null,
          startsAt: input.startsAt ? new Date(input.startsAt) : null,
        },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.TOURNAMENT_CREATED,
          targetType: "Tournament",
          targetId: tournament.id,
          metadata: { name: tournament.name, format: tournament.format },
          ipAddress,
        },
        tx,
      );

      return tournament;
    });
  }

  static async updateStatus(actorId: string, id: string, status: TournamentStatus, ipAddress?: string) {
    const existing = await prisma.tournament.findUnique({ where: { id } });
    if (!existing) throw new AppError("Tournament not found", 404, "NOT_FOUND");

    return prisma.$transaction(async (tx) => {
      const updated = await tx.tournament.update({
        where: { id },
        data: { status },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.TOURNAMENT_UPDATED,
          targetType: "Tournament",
          targetId: id,
          metadata: { previousStatus: existing.status, nextStatus: status },
          ipAddress,
        },
        tx,
      );

      return updated;
    });
  }

  static async registerUser(tournamentId: string, userId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { _count: { select: { participants: true } } },
    });
    if (!tournament) throw new AppError("Tournament not found", 404, "NOT_FOUND");

    if (
      tournament.status !== TournamentStatus.REGISTRATION_OPEN &&
      tournament.status !== TournamentStatus.CHECK_IN
    ) {
      throw new AppError("Registration is not open for this tournament", 409, "INVALID_STATE");
    }

    if (tournament.maxPlayers && tournament._count.participants >= tournament.maxPlayers) {
      throw new AppError("Tournament is full", 409, "TOURNAMENT_FULL");
    }

    const existing = await prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });
    if (existing) throw new AppError("User already registered", 409, "CONFLICT");

    return prisma.tournamentParticipant.create({
      data: {
        tournamentId,
        userId,
        seed: tournament._count.participants + 1,
        status: ParticipantStatus.REGISTERED,
      },
    });
  }

  static async checkIn(tournamentId: string, userId: string) {
    const participant = await prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });
    if (!participant) throw new AppError("Registration not found", 404, "NOT_FOUND");

    return prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: { status: ParticipantStatus.CHECKED_IN },
    });
  }

  static async generateSingleElimBracket(actorId: string, tournamentId: string, ipAddress?: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        participants: {
          where: { status: { in: [ParticipantStatus.CHECKED_IN, ParticipantStatus.REGISTERED] } },
          orderBy: [{ seed: "asc" }, { createdAt: "asc" }],
        },
        matches: { select: { id: true } },
      },
    });

    if (!tournament) throw new AppError("Tournament not found", 404, "NOT_FOUND");
    if (tournament.matches.length > 0) throw new AppError("Bracket already generated", 409, "CONFLICT");
    if (tournament.participants.length < 2) {
      throw new AppError("At least 2 participants are required", 400, "BAD_REQUEST");
    }

    const size = nextPowerOfTwo(tournament.participants.length);
    const totalRounds = Math.log2(size);
    const slots = Array.from({ length: size }, (_, i) => tournament.participants[i] ?? null);

    return prisma.$transaction(async (tx) => {
      for (let round = 1; round <= totalRounds; round++) {
        const matchesInRound = size / Math.pow(2, round);
        for (let m = 1; m <= matchesInRound; m++) {
          const pA = round === 1 ? slots[(m - 1) * 2] : null;
          const pB = round === 1 ? slots[(m - 1) * 2 + 1] : null;

          const isBye = round === 1 && ((pA && !pB) || (!pA && pB));
          const winnerUserId = isBye ? (pA ?? pB)!.userId : null;

          await tx.match.create({
            data: {
              tournamentId,
              roundNumber: round,
              matchNumber: m,
              bracketSide: "WINNERS",
              participantAId: pA?.id ?? null,
              participantBId: pB?.id ?? null,
              winnerUserId,
              status: isBye ? "COMPLETED" : pA && pB ? "READY" : "PENDING",
            },
          });
        }
      }

      const updated = await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: TournamentStatus.IN_PROGRESS },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.BRACKET_GENERATED,
          targetType: "Tournament",
          targetId: tournamentId,
          metadata: { participantsCount: tournament.participants.length, totalRounds },
          ipAddress,
        },
        tx,
      );

      return updated;
    });
  }
}