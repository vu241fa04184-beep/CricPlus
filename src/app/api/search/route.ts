import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { searchAndSyncPlayers, syncSeriesAndStandings } from "@/lib/cricket-api/sync-service";
import { isCricketApiConfigured } from "@/lib/cricket-api/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const syncExternal = searchParams.get("external") === "1";

  if (!query) {
    return NextResponse.json({
      teams: [],
      players: [],
      tournaments: [],
      matches: [],
    });
  }

  if (syncExternal && isCricketApiConfigured() && query.length >= 3) {
    await Promise.all([
      searchAndSyncPlayers(query),
      syncSeriesAndStandings(query),
    ]);
  }

  const [teams, players, tournaments, matches] = await Promise.all([
    prisma.team.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { shortName: { contains: query, mode: "insensitive" } },
          { country: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 10,
      orderBy: { name: "asc" },
    }),
    prisma.player.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { country: { contains: query, mode: "insensitive" } },
          { role: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 10,
      orderBy: { name: "asc" },
    }),
    prisma.tournament.findMany({
      where: {
        name: { contains: query, mode: "insensitive" },
      },
      take: 10,
      orderBy: { startDate: "desc" },
    }),
    prisma.match.findMany({
      where: {
        OR: [
          { name: { contains: query, mode: "insensitive" } },
          { venue: { contains: query, mode: "insensitive" } },
          { homeTeam: { name: { contains: query, mode: "insensitive" } } },
          { awayTeam: { name: { contains: query, mode: "insensitive" } } },
        ],
      },
      include: {
        homeTeam: true,
        awayTeam: true,
        tournament: true,
        scores: { orderBy: { inningsNumber: "asc" } },
      },
      take: 12,
      orderBy: { startTime: "desc" },
    }),
  ]);

  return NextResponse.json({ teams, players, tournaments, matches });
}
