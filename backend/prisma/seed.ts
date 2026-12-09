import { PrismaClient, Role, StatDataType } from "@prisma/client";
import argon2 from "argon2";

const prisma = new PrismaClient();

async function main() {
  const adminPasswordHash = await argon2.hash("AdminDemo!2026");
  const playerPasswordHash = await argon2.hash("PlayerDemo!2026");
  const spectatorPasswordHash = await argon2.hash("SpectatorDemo!2026");

  await prisma.user.upsert({
    where: { email: "admin.demo@example.invalid" },
    update: {},
    create: {
      email: "admin.demo@example.invalid",
      username: "admin_demo",
      passwordHash: adminPasswordHash,
      role: Role.ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { email: "player.demo@example.invalid" },
    update: {},
    create: {
      email: "player.demo@example.invalid",
      username: "player_demo",
      passwordHash: playerPasswordHash,
      role: Role.PLAYER,
    },
  });

  await prisma.user.upsert({
    where: { email: "spectator.demo@example.invalid" },
    update: {},
    create: {
      email: "spectator.demo@example.invalid",
      username: "spectator_demo",
      passwordHash: spectatorPasswordHash,
      role: Role.SPECTATOR,
    },
  });

  const arenaGame = await prisma.game.upsert({
    where: { slug: "arena-clash" },
    update: {},
    create: {
      name: "Arena Clash",
      slug: "arena-clash",
      description: "Jeu compétitif d'arène fictif pour démonstration",
      category: "esport",
    },
  });

  const statDefinitions = [
    {
      key: "champion_played",
      label: "Personnage joué",
      dataType: StatDataType.SELECT,
      options: ["Vanguard", "Aegis", "Zephyr", "Chronos"],
      sortOrder: 1,
    },
    {
      key: "map_name",
      label: "Carte",
      dataType: StatDataType.SELECT,
      options: ["Citadel", "Sunken Temple", "Sky Spire"],
      sortOrder: 2,
    },
    {
      key: "eliminations",
      label: "Éliminations",
      dataType: StatDataType.NUMBER,
      sortOrder: 3,
    },
    {
      key: "mvp",
      label: "MVP de la manche",
      dataType: StatDataType.BOOLEAN,
      sortOrder: 4,
    },
  ];

  for (const stat of statDefinitions) {
    await prisma.gameStat.upsert({
      where: {
        gameId_key: {
          gameId: arenaGame.id,
          key: stat.key,
        },
      },
      update: {
        label: stat.label,
        dataType: stat.dataType,
        options: stat.options ?? undefined,
        sortOrder: stat.sortOrder,
      },
      create: {
        gameId: arenaGame.id,
        key: stat.key,
        label: stat.label,
        dataType: stat.dataType,
        options: stat.options ?? undefined,
        sortOrder: stat.sortOrder,
      },
    });
  }

  await prisma.game.upsert({
    where: { slug: "table-soccer-club" },
    update: {},
    create: {
      name: "Table Soccer Club",
      slug: "table-soccer-club",
      description: "Babyfoot en double ou solo",
      category: "table_football",
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });