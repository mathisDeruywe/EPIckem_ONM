import { AuditAction, Prisma, StatDataType } from "@prisma/client";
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

export class GamesService {
  static async listGames() {
    return prisma.game.findMany({
      include: {
        stats: {
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });
  }

  static async getGameById(gameId: string) {
    const game = await prisma.game.findUnique({
      where: { id: gameId },
      include: {
        stats: {
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (!game) {
      throw new AppError("Game not found", 404, "NOT_FOUND");
    }

    return game;
  }

  static async createGame(
    actorId: string,
    input: {
      name: string;
      slug?: string;
      description?: string;
      category?: string;
      isActive?: boolean;
    },
    ipAddress?: string,
  ) {
    const name = input.name.trim();
    const slug = toSlug(input.slug ?? name);

    if (!slug) {
      throw new AppError("Invalid game slug", 400, "BAD_REQUEST");
    }

    const existing = await prisma.game.findFirst({
      where: { OR: [{ name }, { slug }] },
      select: { id: true },
    });

    if (existing) {
      throw new AppError("A game with this name or slug already exists", 409, "CONFLICT");
    }

    return prisma.$transaction(async (tx) => {
      const game = await tx.game.create({
        data: {
          name,
          slug,
          description: input.description?.trim() ?? null,
          category: input.category?.trim() ?? null,
          isActive: input.isActive ?? true,
        },
        include: { stats: true },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.GAME_CREATED,
          targetType: "Game",
          targetId: game.id,
          metadata: { name: game.name, slug: game.slug, category: game.category },
          ipAddress,
        },
        tx,
      );

      return game;
    });
  }

  static async updateGame(
    actorId: string,
    gameId: string,
    input: {
      name?: string;
      description?: string | null;
      category?: string | null;
      isActive?: boolean;
    },
    ipAddress?: string,
  ) {
    const current = await prisma.game.findUnique({ where: { id: gameId } });
    if (!current) {
      throw new AppError("Game not found", 404, "NOT_FOUND");
    }

    const nextName = input.name ? input.name.trim() : current.name;
    const nextSlug = input.name ? toSlug(nextName) : current.slug;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.game.update({
        where: { id: gameId },
        data: {
          name: nextName,
          slug: nextSlug,
          description: input.description !== undefined ? input.description : current.description,
          category: input.category !== undefined ? input.category : current.category,
          isActive: input.isActive !== undefined ? input.isActive : current.isActive,
        },
        include: { stats: { orderBy: { sortOrder: "asc" } } },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.GAME_UPDATED,
          targetType: "Game",
          targetId: updated.id,
          metadata: { changes: input },
          ipAddress,
        },
        tx,
      );

      return updated;
    });
  }

  static async deleteGame(actorId: string, gameId: string, ipAddress?: string) {
    const current = await prisma.game.findUnique({ where: { id: gameId } });
    if (!current) {
      throw new AppError("Game not found", 404, "NOT_FOUND");
    }

    await prisma.$transaction(async (tx) => {
      await tx.game.delete({ where: { id: gameId } });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.GAME_DELETED,
          targetType: "Game",
          targetId: gameId,
          metadata: { name: current.name, slug: current.slug },
          ipAddress,
        },
        tx,
      );
    });
  }

  static async addGameStat(
    actorId: string,
    gameId: string,
    input: {
      key: string;
      label: string;
      dataType: StatDataType;
      options?: string[];
      isPickemEligible?: boolean;
      sortOrder?: number;
    },
    ipAddress?: string,
  ) {
    const game = await prisma.game.findUnique({ where: { id: gameId }, select: { id: true } });
    if (!game) {
      throw new AppError("Game not found", 404, "NOT_FOUND");
    }

    const key = toSlug(input.key).replace(/-/g, "_");
    if (!key) {
      throw new AppError("Invalid stat key", 400, "BAD_REQUEST");
    }

    const duplicate = await prisma.gameStat.findUnique({
      where: { gameId_key: { gameId, key } },
      select: { id: true },
    });

    if (duplicate) {
      throw new AppError("Stat key already exists for this game", 409, "CONFLICT");
    }

    return prisma.$transaction(async (tx) => {
      const stat = await tx.gameStat.create({
        data: {
          gameId,
          key,
          label: input.label.trim(),
          dataType: input.dataType,
          options: input.options ? (input.options as unknown as Prisma.InputJsonValue) : Prisma.JsonNull,
          isPickemEligible: input.isPickemEligible ?? true,
          sortOrder: input.sortOrder ?? 0,
        },
      });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.GAME_STAT_CREATED,
          targetType: "GameStat",
          targetId: stat.id,
          metadata: { gameId, key: stat.key, dataType: stat.dataType },
          ipAddress,
        },
        tx,
      );

      return stat;
    });
  }

  static async deleteGameStat(actorId: string, gameId: string, statId: string, ipAddress?: string) {
    const stat = await prisma.gameStat.findFirst({
      where: { id: statId, gameId },
    });

    if (!stat) {
      throw new AppError("Game stat not found", 404, "NOT_FOUND");
    }

    await prisma.$transaction(async (tx) => {
      await tx.gameStat.delete({ where: { id: statId } });

      await AuditService.record(
        {
          actorId,
          action: AuditAction.GAME_STAT_DELETED,
          targetType: "GameStat",
          targetId: statId,
          metadata: { gameId, key: stat.key },
          ipAddress,
        },
        tx,
      );
    });
  }
}