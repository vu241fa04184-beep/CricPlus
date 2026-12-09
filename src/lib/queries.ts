import { MatchFormat, MatchStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getActiveCricketProvider, isCricketApiConfigured } from "@/lib/cricket-api/client";
import {
  DEFAULT_TIMEZONE,
  getDateKeyInTimezone,
  getTodayTomorrowKeys,
  sanitizeTimezone,
} from "@/lib/timezone";

export async function getSyncStatusSummary() {
  const [lastSuccess, lastRun] = await Promise.all([
    prisma.syncLog.findFirst({
      where: { status: "SUCCESS" },
      orderBy: { completedAt: "desc" },
    }),
    prisma.syncLog.findFirst({
      orderBy: { completedAt: "desc" },
    }),
  ]);

  const provider = getActiveCricketProvider();
  const providerLabel =
    provider === "rapidapi"
      ? "Cricket Live Line Advance (RapidAPI)"
      : provider === "cricapi"
      ? "CricketData.org API"
      : "No API Key Configured";

  return {
    apiConfigured: isCricketApiConfigured(),
    providerLabel,
    lastSyncedAt: lastSuccess?.completedAt.toISOString() ?? null,
    lastRunStatus: lastRun?.status ?? null,
    lastRunError: lastRun?.status === "ERROR" || lastRun?.status === "SKIPPED"
      ? lastRun.errorMessage
      : null,
    creditsRemaining: lastRun?.apiCreditsRemaining ?? null,
  };
}

export async function getFavouriteTeamIds(userId?: string | null): Promise<string[]> {
  if (!userId) return [];
  const favs = await prisma.favouriteTeam.findMany({
    where: { userId },
    select: { teamId: true },
  });
  return favs.map((f) => f.teamId);
}

const matchInclude = {
  homeTeam: true,
  awayTeam: true,
  tournament: true,
  scores: {
    orderBy: { inningsNumber: "asc" as const },
  },
} satisfies Prisma.MatchInclude;

export type MatchWithDetails = Prisma.MatchGetPayload<{
  include: typeof matchInclude;
}>;

export function sortMatchesWithFavouritesFirst(
  matches: MatchWithDetails[],
  favIds: Set<string>
): MatchWithDetails[] {
  if (favIds.size === 0) return matches;
  return [...matches].sort((a, b) => {
    const aFav = favIds.has(a.homeTeamId) || favIds.has(a.awayTeamId) ? 1 : 0;
    const bFav = favIds.has(b.homeTeamId) || favIds.has(b.awayTeamId) ? 1 : 0;
    if (aFav !== bFav) return bFav - aFav;
    return a.startTime.getTime() - b.startTime.getTime();
  });
}

export async function queryMatches(options: {
  userId?: string | null;
  timeZone?: string;
  bucket?: "live" | "today" | "tomorrow" | "upcoming" | "completed" | "all";
  format?: MatchFormat;
  status?: MatchStatus;
  tournamentId?: string;
  teamId?: string;
  dateKey?: string;
  page?: number;
  limit?: number;
}) {
  const tz = sanitizeTimezone(options.timeZone ?? DEFAULT_TIMEZONE);
  const { todayKey, tomorrowKey } = getTodayTomorrowKeys(tz);
  const favIds = new Set(await getFavouriteTeamIds(options.userId));

  const where: Prisma.MatchWhereInput = {};
  if (options.format) where.format = options.format;
  if (options.status) where.status = options.status;
  if (options.tournamentId) where.tournamentId = options.tournamentId;
  if (options.teamId) {
    where.OR = [{ homeTeamId: options.teamId }, { awayTeamId: options.teamId }];
  }

  if (options.bucket === "live") {
    where.status = MatchStatus.LIVE;
  } else if (options.bucket === "completed") {
    where.status = MatchStatus.COMPLETED;
  } else if (options.bucket === "upcoming") {
    where.status = MatchStatus.UPCOMING;
  }

  const allMatching = await prisma.match.findMany({
    where,
    include: matchInclude,
    orderBy:
      options.bucket === "completed"
        ? { startTime: "desc" }
        : { startTime: "asc" },
    take: 250,
  });

  let filtered = allMatching;
  if (options.bucket === "today") {
    filtered = allMatching.filter((m) => getDateKeyInTimezone(m.startTime, tz) === todayKey);
  } else if (options.bucket === "tomorrow") {
    filtered = allMatching.filter(
      (m) =>
        getDateKeyInTimezone(m.startTime, tz) === tomorrowKey &&
        m.status !== MatchStatus.CANCELLED
    );
  } else if (options.dateKey) {
    filtered = allMatching.filter(
      (m) => getDateKeyInTimezone(m.startTime, tz) === options.dateKey
    );
  }

  const sorted =
    options.bucket === "completed"
      ? filtered
      : sortMatchesWithFavouritesFirst(filtered, favIds);

  const page = Math.max(1, options.page ?? 1);
  const limit = Math.min(50, Math.max(1, options.limit ?? 24));
  const total = sorted.length;
  const items = sorted.slice((page - 1) * limit, page * limit);

  return {
    items,
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    timeZone: tz,
    todayKey,
    tomorrowKey,
  };
}
