import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { syncMatchScorecard } from "@/lib/cricket-api/sync-service";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await syncMatchScorecard(id);

  const match = await prisma.match.findUnique({
    where: { id },
    include: {
      homeTeam: true,
      awayTeam: true,
      tournament: true,
      scores: { orderBy: { inningsNumber: "asc" } },
    },
  });

  if (!match) {
    return NextResponse.json({ error: "Match not found" }, { status: 404 });
  }

  return NextResponse.json({ match });
}
