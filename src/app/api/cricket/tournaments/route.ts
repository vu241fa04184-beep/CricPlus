import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncSeriesAndStandings } from "@/lib/cricket-api/sync-service";
import { isCricketApiConfigured } from "@/lib/cricket-api/client";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const query = (searchParams.get("q") || "").trim();
  const refresh = searchParams.get("refresh") === "1";

  if (refresh && isCricketApiConfigured()) {
    await syncSeriesAndStandings(query || undefined);
  }

  const tournaments = await prisma.tournament.findMany({
    where: query ? { name: { contains: query, mode: "insensitive" } } : {},
    include: {
      _count: { select: { matches: true, standings: true } },
    },
    orderBy: [{ startDate: "desc" }, { updatedAt: "desc" }],
    take: 40,
  });

  return NextResponse.json({ tournaments });
}
