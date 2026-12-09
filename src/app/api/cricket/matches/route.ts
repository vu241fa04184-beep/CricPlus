import { MatchFormat, MatchStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getSyncStatusSummary, queryMatches } from "@/lib/queries";

export async function GET(req: Request) {
  const user = await getCurrentUser();
  const { searchParams } = new URL(req.url);

  const bucketParam = searchParams.get("bucket") || "all";
  const bucket = (
    ["live", "today", "tomorrow", "upcoming", "completed", "all"].includes(bucketParam)
      ? bucketParam
      : "all"
  ) as "live" | "today" | "tomorrow" | "upcoming" | "completed" | "all";

  const formatParam = searchParams.get("format")?.toUpperCase();
  const format =
    formatParam && Object.values(MatchFormat).includes(formatParam as MatchFormat)
      ? (formatParam as MatchFormat)
      : undefined;

  const statusParam = searchParams.get("status")?.toUpperCase();
  const status =
    statusParam && Object.values(MatchStatus).includes(statusParam as MatchStatus)
      ? (statusParam as MatchStatus)
      : undefined;

  const tournamentId = searchParams.get("tournamentId") || undefined;
  const teamId = searchParams.get("teamId") || undefined;
  const dateKey = searchParams.get("date") || undefined;
  const page = Number(searchParams.get("page") || "1");
  const limit = Number(searchParams.get("limit") || "24");

  const [matches, syncStatus] = await Promise.all([
    queryMatches({
      userId: user?.id,
      timeZone: searchParams.get("tz") || user?.timezone,
      bucket,
      format,
      status,
      tournamentId,
      teamId,
      dateKey,
      page: Number.isFinite(page) ? page : 1,
      limit: Number.isFinite(limit) ? limit : 24,
    }),
    getSyncStatusSummary(),
  ]);

  return NextResponse.json({ ...matches, syncStatus });
}
