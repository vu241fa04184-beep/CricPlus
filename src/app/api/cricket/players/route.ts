import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { searchAndSyncPlayers } from "@/lib/cricket-api/sync-service";
import { isCricketApiConfigured } from "@/lib/cricket-api/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(searchParams.get("page") || "1"));
  const limit = 24;

  if (query.length >= 2 && isCricketApiConfigured()) {
    await searchAndSyncPlayers(query);
  }

  const where = query
    ? {
        OR: [
          { name: { contains: query, mode: "insensitive" as const } },
          { country: { contains: query, mode: "insensitive" as const } },
          { role: { contains: query, mode: "insensitive" as const } },
        ],
      }
    : {};

  const [players, total] = await Promise.all([
    prisma.player.findMany({
      where,
      include: {
        team: true,
        statistics: true,
      },
      orderBy: { name: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.player.count({ where }),
  ]);

  return NextResponse.json({
    players,
    total,
    page,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    apiConfigured: isCricketApiConfigured(),
  });
}
