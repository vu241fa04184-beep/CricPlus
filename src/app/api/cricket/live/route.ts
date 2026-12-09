import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { syncMatchesAndSchedules } from "@/lib/cricket-api/sync-service";
import { isCricketApiConfigured } from "@/lib/cricket-api/client";
import { getSyncStatusSummary, queryMatches } from "@/lib/queries";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);
  const forceRefresh = searchParams.get("refresh") === "1";

  if (isCricketApiConfigured()) {
    const lastLiveLog = await prisma.syncLog.findFirst({
      where: { syncType: "LIVE", status: "SUCCESS" },
      orderBy: { completedAt: "desc" },
    });

    const staleMs = lastLiveLog
      ? Date.now() - lastLiveLog.completedAt.getTime()
      : Number.POSITIVE_INFINITY;

    if (forceRefresh || staleMs > 60_000) {
      await syncMatchesAndSchedules("live");
    }
  }

  const [liveData, syncStatus] = await Promise.all([
    queryMatches({
      userId: user?.id,
      timeZone: user?.timezone,
      bucket: "live",
      limit: 50,
    }),
    getSyncStatusSummary(),
  ]);

  return NextResponse.json({
    matches: liveData.items,
    syncStatus,
  });
}
