import { MatchFormat, MatchStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeRunRate } from "@/lib/timezone";
import { generateNotificationsForMatch, generateUpcomingTomorrowNotifications } from "@/lib/notifications";
import {
  fetchAllMatches,
  fetchCurrentMatches,
  fetchMatchInfo,
  fetchMatchScorecard,
  fetchPlayerInfo,
  fetchPlayersList,
  fetchSeriesInfo,
  fetchSeriesList,
  fetchSeriesPoints,
  getActiveCricketProvider,
  isCricketApiConfigured,
} from "./client";
import {
  rapidSearchAndSyncPlayers,
  rapidSyncMatchScorecard,
  rapidSyncMatchesAndSchedules,
  rapidSyncPlayerDetails,
  rapidSyncSeriesAndStandings,
  rapidSyncTournamentDetails,
} from "./rapidapi-sync";
import type {
  CricApiInningScorecard,
  CricApiMatch,
  CricApiPlayerInfo,
  NormalizedScorecardInning,
} from "./types";

function normalizeMatchFormat(raw?: string): MatchFormat {
  const val = (raw || "").toLowerCase().trim();
  if (val.includes("test")) return MatchFormat.TEST;
  if (val.includes("odi")) return MatchFormat.ODI;
  if (val.includes("t20")) return MatchFormat.T20;
  return MatchFormat.OTHER;
}

export function classifyMatchStatus(apiMatch: CricApiMatch): MatchStatus {
  const statusLower = (apiMatch.status || "").toLowerCase();

  if (
    statusLower.includes("postponed") ||
    statusLower.includes("rescheduled") ||
    statusLower.includes("delayed to")
  ) {
    return MatchStatus.POSTPONED;
  }

  if (
    statusLower.includes("cancelled") ||
    statusLower.includes("canceled") ||
    statusLower.includes("abandoned")
  ) {
    return MatchStatus.CANCELLED;
  }

  if (
    apiMatch.matchEnded === true ||
    statusLower.includes("won by") ||
    statusLower.includes("match tied") ||
    statusLower.includes("match drawn") ||
    statusLower.includes("no result")
  ) {
    return MatchStatus.COMPLETED;
  }

  if (apiMatch.matchStarted === true) {
    return MatchStatus.LIVE;
  }

  const startMs = parseMatchDateTime(apiMatch).getTime();
  if (!Number.isNaN(startMs) && startMs > Date.now()) {
    return MatchStatus.UPCOMING;
  }

  if (apiMatch.matchStarted === false) {
    return MatchStatus.UPCOMING;
  }

  return MatchStatus.UPCOMING;
}

function parseMatchDateTime(apiMatch: CricApiMatch): Date {
  if (apiMatch.dateTimeGMT) {
    const raw = apiMatch.dateTimeGMT.endsWith("Z")
      ? apiMatch.dateTimeGMT
      : `${apiMatch.dateTimeGMT}Z`;
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  if (apiMatch.date) {
    const parsed = new Date(`${apiMatch.date}T00:00:00Z`);
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function slugifyTeamKey(name: string): string {
  return `team:${name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
}

async function upsertTeamFromApi(params: {
  name: string;
  shortName?: string;
  logo?: string;
}) {
  const cleanName = params.name.trim() || "TBD";
  const externalApiId = slugifyTeamKey(cleanName);

  const existingByName = await prisma.team.findFirst({
    where: {
      OR: [
        { externalApiId },
        { name: { equals: cleanName, mode: "insensitive" } },
      ],
    },
  });

  if (existingByName) {
    if ((params.logo && !existingByName.logo) || (params.shortName && !existingByName.shortName)) {
      return prisma.team.update({
        where: { id: existingByName.id },
        data: {
          logo: existingByName.logo || params.logo || undefined,
          shortName: existingByName.shortName || params.shortName || undefined,
        },
      });
    }
    return existingByName;
  }

  return prisma.team.upsert({
    where: { externalApiId },
    update: {
      name: cleanName,
      shortName: params.shortName || undefined,
      logo: params.logo || undefined,
    },
    create: {
      externalApiId,
      name: cleanName,
      shortName: params.shortName || cleanName.slice(0, 3).toUpperCase(),
      logo: params.logo,
    },
  });
}

async function upsertTournamentFromSeriesId(seriesId?: string, fallbackName?: string) {
  if (!seriesId) return null;

  const existing = await prisma.tournament.findUnique({
    where: { externalApiId: seriesId },
  });
  if (existing) return existing;

  return prisma.tournament.create({
    data: {
      externalApiId: seriesId,
      name: fallbackName || "Cricket Series",
    },
  });
}

function resolveTeamForInning(
  inningLabel: string,
  homeTeam: { id: string; name: string; shortName: string | null },
  awayTeam: { id: string; name: string; shortName: string | null }
): string | null {
  const lower = inningLabel.toLowerCase();
  if (lower.includes(homeTeam.name.toLowerCase())) return homeTeam.id;
  if (lower.includes(awayTeam.name.toLowerCase())) return awayTeam.id;
  if (homeTeam.shortName && lower.includes(homeTeam.shortName.toLowerCase())) return homeTeam.id;
  if (awayTeam.shortName && lower.includes(awayTeam.shortName.toLowerCase())) return awayTeam.id;
  return null;
}

function toNum(v: unknown): number {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (typeof v === "string") {
    const n = Number(v);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

function normalizeScorecards(raw?: CricApiInningScorecard[]): NormalizedScorecardInning[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((inning, idx) => {
    const title = inning.inning || inning.title || `Innings ${idx + 1}`;
    const batting = (inning.batting || []).map((b) => {
      const name =
        typeof b.batsman === "string"
          ? b.batsman
          : b.batsman?.name || "Unknown Batter";
      const dismissal =
        b["dismissal-text"] || b["dismissal-info"] || b.dismissal || "not out";
      return {
        name,
        dismissal,
        runs: toNum(b.r ?? b.R),
        balls: toNum(b.b ?? b.B),
        fours: toNum(b["4s"]),
        sixes: toNum(b["6s"]),
        strikeRate: toNum(b.sr ?? b.SR),
      };
    });

    const bowling = (inning.bowling || []).map((bw) => {
      const name =
        typeof bw.bowler === "string"
          ? bw.bowler
          : bw.bowler?.name || "Unknown Bowler";
      return {
        name,
        overs: toNum(bw.o ?? bw.O),
        maidens: toNum(bw.m ?? bw.M),
        runs: toNum(bw.r ?? bw.R),
        wickets: toNum(bw.w ?? bw.W),
        noBalls: toNum(bw.nb ?? bw.NB),
        wides: toNum(bw.wd ?? bw.WD),
        economy: toNum(bw.eco ?? bw.ECO),
      };
    });

    const extras = inning.extras
      ? {
          total: toNum(inning.extras.r),
          byes: toNum(inning.extras.b),
          legByes: toNum(inning.extras.lb),
          wides: toNum(inning.extras.w),
          noBalls: toNum(inning.extras.nb),
          penalty: toNum(inning.extras.p),
        }
      : undefined;

    const fallOfWickets = Array.isArray(inning.fallOfWickets)
      ? inning.fallOfWickets.map((f) => JSON.stringify(f))
      : undefined;

    return {
      title,
      batting,
      bowling,
      extras,
      fallOfWickets,
    };
  });
}

async function upsertMatchRecord(apiMatch: CricApiMatch) {
  const teamNames = apiMatch.teams && apiMatch.teams.length >= 2
    ? apiMatch.teams
    : (apiMatch.teamInfo || []).map((t) => t.name);

  const homeName = teamNames[0] || "Team A";
  const awayName = teamNames[1] || "Team B";

  const homeInfo = (apiMatch.teamInfo || []).find(
    (t) => t.name.toLowerCase() === homeName.toLowerCase()
  ) || apiMatch.teamInfo?.[0];
  const awayInfo = (apiMatch.teamInfo || []).find(
    (t) => t.name.toLowerCase() === awayName.toLowerCase()
  ) || apiMatch.teamInfo?.[1];

  const [homeTeam, awayTeam] = await Promise.all([
    upsertTeamFromApi({
      name: homeName,
      shortName: homeInfo?.shortname,
      logo: homeInfo?.img,
    }),
    upsertTeamFromApi({
      name: awayName,
      shortName: awayInfo?.shortname,
      logo: awayInfo?.img,
    }),
  ]);

  const tournament = await upsertTournamentFromSeriesId(apiMatch.series_id);
  const existing = await prisma.match.findUnique({
    where: { externalApiId: apiMatch.id },
  });

  const status = classifyMatchStatus(apiMatch);
  const format = normalizeMatchFormat(apiMatch.matchType);
  const startTime = parseMatchDateTime(apiMatch);
  const scores = Array.isArray(apiMatch.score) ? apiMatch.score : [];
  const currentInnings = scores.length > 0 ? scores.length : existing?.currentInnings ?? null;

  // Calculate target & required run rate for limited-overs 2nd innings chase
  let targetScore: number | null = existing?.targetScore ?? null;
  let requiredRunRate: number | null = existing?.requiredRunRate ?? null;

  if ((format === MatchFormat.ODI || format === MatchFormat.T20) && scores.length >= 2) {
    const firstRuns = toNum(scores[0].r ?? scores[0].runs);
    const secondRuns = toNum(scores[1].r ?? scores[1].runs);
    const secondOvers = toNum(scores[1].o ?? scores[1].overs);
    const maxOvers = format === MatchFormat.T20 ? 20 : 50;
    targetScore = firstRuns + 1;

    const completedOvers = Math.floor(secondOvers);
    const ballsBowled = completedOvers * 6 + Math.round((secondOvers - completedOvers) * 10);
    const remainingOvers = (maxOvers * 6 - ballsBowled) / 6;
    const runsNeeded = targetScore - secondRuns;
    if (remainingOvers > 0 && runsNeeded > 0 && status === MatchStatus.LIVE) {
      requiredRunRate = Number((runsNeeded / remainingOvers).toFixed(2));
    } else {
      requiredRunRate = null;
    }
  }

  const resultText =
    status === MatchStatus.COMPLETED ? apiMatch.status || existing?.resultText || null : null;

  const savedMatch = await prisma.match.upsert({
    where: { externalApiId: apiMatch.id },
    update: {
      name: apiMatch.name || `${homeTeam.name} vs ${awayTeam.name}`,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      tournamentId: tournament?.id ?? existing?.tournamentId ?? null,
      format,
      venue: apiMatch.venue || existing?.venue || null,
      startTime,
      status,
      statusText: apiMatch.status || existing?.statusText || null,
      tossWinner: apiMatch.tossWinner || existing?.tossWinner || null,
      tossDecision: apiMatch.tossChoice || existing?.tossDecision || null,
      resultText,
      playerOfTheMatch: apiMatch.playerOfTheMatch || existing?.playerOfTheMatch || null,
      currentInnings,
      targetScore,
      requiredRunRate,
      matchStarted: Boolean(apiMatch.matchStarted),
      matchEnded: Boolean(apiMatch.matchEnded),
      lastSyncedAt: new Date(),
    },
    create: {
      externalApiId: apiMatch.id,
      name: apiMatch.name || `${homeTeam.name} vs ${awayTeam.name}`,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      tournamentId: tournament?.id ?? null,
      format,
      venue: apiMatch.venue || null,
      startTime,
      status,
      statusText: apiMatch.status || null,
      tossWinner: apiMatch.tossWinner || null,
      tossDecision: apiMatch.tossChoice || null,
      resultText,
      playerOfTheMatch: apiMatch.playerOfTheMatch || null,
      currentInnings,
      targetScore,
      requiredRunRate,
      matchStarted: Boolean(apiMatch.matchStarted),
      matchEnded: Boolean(apiMatch.matchEnded),
      lastSyncedAt: new Date(),
    },
  });

  // Sync innings scores
  for (let i = 0; i < scores.length; i++) {
    const s = scores[i];
    const runs = toNum(s.r ?? s.runs);
    const wickets = toNum(s.w ?? s.wickets);
    const overs = toNum(s.o ?? s.overs);
    const inningLabel = s.inning || `Innings ${i + 1}`;
    const teamId = resolveTeamForInning(inningLabel, homeTeam, awayTeam);

    await prisma.score.upsert({
      where: {
        matchId_inningsNumber: {
          matchId: savedMatch.id,
          inningsNumber: i + 1,
        },
      },
      update: {
        teamId,
        inningLabel,
        runs,
        wickets,
        overs,
        runRate: computeRunRate(runs, overs),
      },
      create: {
        matchId: savedMatch.id,
        teamId,
        inningLabel,
        runs,
        wickets,
        overs,
        runRate: computeRunRate(runs, overs),
        inningsNumber: i + 1,
      },
    });
  }

  // Generate automatic game-day / live / completion notifications for followers
  await generateNotificationsForMatch({
    id: savedMatch.id,
    name: savedMatch.name,
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    homeTeamName: homeTeam.name,
    awayTeamName: awayTeam.name,
    startTime: savedMatch.startTime,
    status: savedMatch.status,
    previousStatus: existing?.status ?? null,
    statusText: savedMatch.statusText,
    resultText: savedMatch.resultText,
    currentInnings: savedMatch.currentInnings,
    previousInnings: existing?.currentInnings ?? null,
  });

  return savedMatch;
}

export interface SyncSummary {
  ok: boolean;
  configured: boolean;
  recordsSynced: number;
  creditsRemaining?: number;
  error?: string;
  lastSyncedAt: string;
}

export async function syncMatchesAndSchedules(
  mode: "live" | "full" = "live"
): Promise<SyncSummary> {
  if (getActiveCricketProvider() === "rapidapi") {
    return rapidSyncMatchesAndSchedules(mode);
  }
  const startedAt = new Date();
  if (!isCricketApiConfigured()) {
    return {
      ok: false,
      configured: false,
      recordsSynced: 0,
      error: "CRICAPI_KEY is not configured. Add your CricketData.org API key in .env.",
      lastSyncedAt: startedAt.toISOString(),
    };
  }

  let totalSynced = 0;
  let creditsRemaining: number | undefined;

  try {
    const currentRes = await fetchCurrentMatches(0);
    if (!currentRes.ok) {
      await prisma.syncLog.create({
        data: {
          syncType: mode === "live" ? "LIVE" : "FIXTURES",
          status: currentRes.rateLimited ? "SKIPPED" : "ERROR",
          recordsSynced: 0,
          apiCreditsRemaining: currentRes.creditsRemaining,
          errorMessage: currentRes.error,
          startedAt,
          completedAt: new Date(),
        },
      });
      return {
        ok: false,
        configured: true,
        recordsSynced: 0,
        creditsRemaining: currentRes.creditsRemaining,
        error: currentRes.error,
        lastSyncedAt: startedAt.toISOString(),
      };
    }

    creditsRemaining = currentRes.creditsRemaining;
    const matchMap = new Map<string, CricApiMatch>();
    for (const m of currentRes.data || []) {
      if (m?.id) matchMap.set(m.id, m);
    }

    if (mode === "full") {
      const allRes = await fetchAllMatches(0);
      if (allRes.ok && Array.isArray(allRes.data)) {
        creditsRemaining = allRes.creditsRemaining ?? creditsRemaining;
        for (const m of allRes.data) {
          if (m?.id && !matchMap.has(m.id)) {
            matchMap.set(m.id, m);
          }
        }
      }
    }

    for (const apiMatch of matchMap.values()) {
      await upsertMatchRecord(apiMatch);
      totalSynced++;
    }

    await generateUpcomingTomorrowNotifications();

    await prisma.syncLog.create({
      data: {
        syncType: mode === "live" ? "LIVE" : "FIXTURES",
        status: "SUCCESS",
        recordsSynced: totalSynced,
        apiCreditsRemaining: creditsRemaining,
        startedAt,
        completedAt: new Date(),
      },
    });

    return {
      ok: true,
      configured: true,
      recordsSynced: totalSynced,
      creditsRemaining,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown sync failure";
    await prisma.syncLog.create({
      data: {
        syncType: mode === "live" ? "LIVE" : "FIXTURES",
        status: "ERROR",
        recordsSynced: totalSynced,
        apiCreditsRemaining: creditsRemaining,
        errorMessage: message,
        startedAt,
        completedAt: new Date(),
      },
    });

    return {
      ok: false,
      configured: true,
      recordsSynced: totalSynced,
      creditsRemaining,
      error: message,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export async function syncSeriesAndStandings(search?: string): Promise<SyncSummary> {
  if (getActiveCricketProvider() === "rapidapi") {
    return rapidSyncSeriesAndStandings(search);
  }
  const startedAt = new Date();
  if (!isCricketApiConfigured()) {
    return {
      ok: false,
      configured: false,
      recordsSynced: 0,
      error: "CRICAPI_KEY is not configured.",
      lastSyncedAt: startedAt.toISOString(),
    };
  }

  let totalSynced = 0;
  try {
    const seriesRes = await fetchSeriesList(0, search);
    if (!seriesRes.ok || !seriesRes.data) {
      return {
        ok: false,
        configured: true,
        recordsSynced: 0,
        error: seriesRes.error || "Unable to fetch series list",
        lastSyncedAt: startedAt.toISOString(),
      };
    }

    const seriesSlice = seriesRes.data.slice(0, 15);
    for (const s of seriesSlice) {
      const startDate = s.startDate ? new Date(s.startDate) : null;
      const endDate = s.endDate ? new Date(s.endDate) : null;
      const season = startDate && !Number.isNaN(startDate.getTime())
        ? String(startDate.getUTCFullYear())
        : null;

      let format: MatchFormat | null = null;
      if ((s.t20 ?? 0) > 0 && (s.odi ?? 0) === 0 && (s.test ?? 0) === 0) {
        format = MatchFormat.T20;
      } else if ((s.odi ?? 0) > 0 && (s.t20 ?? 0) === 0 && (s.test ?? 0) === 0) {
        format = MatchFormat.ODI;
      } else if ((s.test ?? 0) > 0 && (s.odi ?? 0) === 0 && (s.t20 ?? 0) === 0) {
        format = MatchFormat.TEST;
      }

      const tournament = await prisma.tournament.upsert({
        where: { externalApiId: s.id },
        update: {
          name: s.name,
          season,
          format,
          startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
          endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
          totalMatches: s.matches ?? null,
          odiCount: s.odi ?? null,
          t20Count: s.t20 ?? null,
          testCount: s.test ?? null,
        },
        create: {
          externalApiId: s.id,
          name: s.name,
          season,
          format,
          startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
          endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
          totalMatches: s.matches ?? null,
          odiCount: s.odi ?? null,
          t20Count: s.t20 ?? null,
          testCount: s.test ?? null,
        },
      });
      totalSynced++;

      // Sync standings if supported by API for top 5 recent tournaments to conserve credits
      if (totalSynced <= 5) {
        await syncTournamentPoints(tournament.id, s.id);
      }
    }

    await prisma.syncLog.create({
      data: {
        syncType: "STANDINGS",
        status: "SUCCESS",
        recordsSynced: totalSynced,
        apiCreditsRemaining: seriesRes.creditsRemaining,
        startedAt,
        completedAt: new Date(),
      },
    });

    return {
      ok: true,
      configured: true,
      recordsSynced: totalSynced,
      creditsRemaining: seriesRes.creditsRemaining,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed syncing tournaments";
    return {
      ok: false,
      configured: true,
      recordsSynced: totalSynced,
      error: message,
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export async function syncTournamentDetails(tournamentId: string) {
  if (getActiveCricketProvider() === "rapidapi") {
    return rapidSyncTournamentDetails(tournamentId);
  }
  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
  });
  if (!tournament || !isCricketApiConfigured()) return null;

  const infoRes = await fetchSeriesInfo(tournament.externalApiId);
  if (infoRes.ok && infoRes.data?.matchList) {
    for (const m of infoRes.data.matchList) {
      await upsertMatchRecord({ ...m, series_id: tournament.externalApiId });
    }
  }

  await syncTournamentPoints(tournament.id, tournament.externalApiId);

  return prisma.tournament.findUnique({
    where: { id: tournament.id },
    include: {
      matches: {
        include: { homeTeam: true, awayTeam: true, scores: { orderBy: { inningsNumber: "asc" } } },
        orderBy: { startTime: "asc" },
      },
      standings: {
        include: { team: true },
        orderBy: [{ points: "desc" }, { netRunRate: "desc" }],
      },
    },
  });
}

export async function syncTournamentPoints(tournamentId: string, externalSeriesId: string) {
  if (!isCricketApiConfigured()) return;
  const ptsRes = await fetchSeriesPoints(externalSeriesId);
  if (!ptsRes.ok || !Array.isArray(ptsRes.data) || ptsRes.data.length === 0) return;

  for (let i = 0; i < ptsRes.data.length; i++) {
    const row = ptsRes.data[i];
    const teamName = row.teamname || row.teamName || "";
    if (!teamName) continue;

    const team = await upsertTeamFromApi({
      name: teamName,
      shortName: row.shortname,
      logo: row.img,
    });

    const nrr =
      row.nrr !== undefined && row.nrr !== null && row.nrr !== ""
        ? Number(row.nrr)
        : null;

    await prisma.tournamentStanding.upsert({
      where: {
        tournamentId_teamName: {
          tournamentId,
          teamName,
        },
      },
      update: {
        teamId: team.id,
        teamShortName: row.shortname || team.shortName,
        teamLogo: row.img || team.logo,
        matchesPlayed: toNum(row.matches),
        wins: toNum(row.wins),
        losses: toNum(row.loss ?? row.losses),
        ties: toNum(row.ties),
        noResults: toNum(row.nr),
        points: toNum(row.pts ?? row.points),
        netRunRate: nrr !== null && !Number.isNaN(nrr) ? nrr : null,
        position: i + 1,
      },
      create: {
        tournamentId,
        teamId: team.id,
        teamName,
        teamShortName: row.shortname || team.shortName,
        teamLogo: row.img || team.logo,
        matchesPlayed: toNum(row.matches),
        wins: toNum(row.wins),
        losses: toNum(row.loss ?? row.losses),
        ties: toNum(row.ties),
        noResults: toNum(row.nr),
        points: toNum(row.pts ?? row.points),
        netRunRate: nrr !== null && !Number.isNaN(nrr) ? nrr : null,
        position: i + 1,
      },
    });
  }
}

export async function syncMatchScorecard(matchId: string) {
  if (getActiveCricketProvider() === "rapidapi") {
    return rapidSyncMatchScorecard(matchId);
  }
  const match = await prisma.match.findUnique({
    where: { id: matchId },
  });
  if (!match || !isCricketApiConfigured()) return null;

  const isFresh =
    match.scorecardJson !== null &&
    (match.status === MatchStatus.COMPLETED ||
      Date.now() - match.lastSyncedAt.getTime() < 25_000);

  if (isFresh) return match;

  const [infoRes, scorecardRes] = await Promise.all([
    fetchMatchInfo(match.externalApiId),
    fetchMatchScorecard(match.externalApiId),
  ]);

  const info = infoRes.data;
  const scPayload = scorecardRes.data;
  if (info) {
    await upsertMatchRecord(info);
  }

  const normalizedScorecard = normalizeScorecards(scPayload?.scorecard);

  return prisma.match.update({
    where: { id: match.id },
    data: {
      tossWinner: info?.tossWinner || scPayload?.tossWinner || match.tossWinner,
      tossDecision: info?.tossChoice || scPayload?.tossChoice || match.tossDecision,
      playerOfTheMatch:
        info?.playerOfTheMatch || scPayload?.playerOfTheMatch || match.playerOfTheMatch,
      scorecardJson:
        normalizedScorecard.length > 0
          ? (normalizedScorecard as unknown as Prisma.InputJsonValue)
          : match.scorecardJson ?? Prisma.JsonNull,
      lastSyncedAt: new Date(),
    },
  });
}

function buildPlayerStatsByFormat(info: CricApiPlayerInfo) {
  const statsByFormat = new Map<
    string,
    {
      matches: number;
      innings: number;
      runs: number;
      highScore: string | null;
      average: number;
      strikeRate: number;
      centuries: number;
      halfCenturies: number;
      wickets: number;
      bowlingAverage: number;
      economy: number;
      bestBowling: string | null;
    }
  >();

  for (const s of info.stats || []) {
    const fmt = (s.matchtype || "ALL").toUpperCase();
    const entry = statsByFormat.get(fmt) || {
      matches: 0,
      innings: 0,
      runs: 0,
      highScore: null,
      average: 0,
      strikeRate: 0,
      centuries: 0,
      halfCenturies: 0,
      wickets: 0,
      bowlingAverage: 0,
      economy: 0,
      bestBowling: null,
    };

    const statKey = (s.stat || "").toLowerCase().trim();
    const val = (s.value || "").trim();
    const numVal = Number(val);

    if (s.fn === "batting") {
      if (statKey === "m" || statKey === "mat") entry.matches = Math.max(entry.matches, toNum(numVal));
      else if (statKey === "inn") entry.innings = Math.max(entry.innings, toNum(numVal));
      else if (statKey === "runs") entry.runs = toNum(numVal);
      else if (statKey === "hs") entry.highScore = val || null;
      else if (statKey === "avg") entry.average = toNum(numVal);
      else if (statKey === "sr") entry.strikeRate = toNum(numVal);
      else if (statKey === "100s" || statKey === "100") entry.centuries = toNum(numVal);
      else if (statKey === "50s" || statKey === "50") entry.halfCenturies = toNum(numVal);
    } else if (s.fn === "bowling") {
      if (statKey === "m" || statKey === "mat") entry.matches = Math.max(entry.matches, toNum(numVal));
      else if (statKey === "wkts" || statKey === "w") entry.wickets = toNum(numVal);
      else if (statKey === "avg") entry.bowlingAverage = toNum(numVal);
      else if (statKey === "econ" || statKey === "eco") entry.economy = toNum(numVal);
      else if (statKey === "bbm" || statKey === "bbi") entry.bestBowling = val || null;
    }

    statsByFormat.set(fmt, entry);
  }

  return statsByFormat;
}

export async function searchAndSyncPlayers(query: string) {
  if (getActiveCricketProvider() === "rapidapi" && query.trim()) {
    return rapidSearchAndSyncPlayers(query.trim());
  }
  if (!isCricketApiConfigured() || !query.trim()) {
    return { ok: false, configured: isCricketApiConfigured(), count: 0 };
  }

  const res = await fetchPlayersList(query.trim(), 0);
  if (!res.ok || !Array.isArray(res.data)) {
    return { ok: false, configured: true, count: 0, error: res.error };
  }

  let count = 0;
  for (const item of res.data.slice(0, 20)) {
    if (!item?.id || !item?.name) continue;
    await prisma.player.upsert({
      where: { externalApiId: item.id },
      update: {
        name: item.name,
        country: item.country || undefined,
      },
      create: {
        externalApiId: item.id,
        name: item.name,
        country: item.country || null,
      },
    });
    count++;
  }

  return { ok: true, configured: true, count };
}

export async function syncPlayerDetails(playerId: string) {
  if (getActiveCricketProvider() === "rapidapi") {
    return rapidSyncPlayerDetails(playerId);
  }
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: { statistics: true, team: true },
  });
  if (!player || !isCricketApiConfigured()) return player;

  // Avoid re-fetching if recently updated within 1 hour
  if (
    player.statistics.length > 0 &&
    Date.now() - player.updatedAt.getTime() < 60 * 60 * 1000
  ) {
    return player;
  }

  const res = await fetchPlayerInfo(player.externalApiId);
  if (!res.ok || !res.data) return player;

  const info = res.data;
  const matchedTeam = info.country
    ? await prisma.team.findFirst({
        where: { name: { equals: info.country, mode: "insensitive" } },
      })
    : null;

  await prisma.player.update({
    where: { id: player.id },
    data: {
      name: info.name || player.name,
      country: info.country || player.country,
      role: info.role || player.role,
      battingStyle: info.battingStyle || player.battingStyle,
      bowlingStyle: info.bowlingStyle || player.bowlingStyle,
      dateOfBirth: info.dateOfBirth || player.dateOfBirth,
      placeOfBirth: info.placeOfBirth || player.placeOfBirth,
      image: info.playerImg || player.image,
      teamId: matchedTeam?.id ?? player.teamId,
    },
  });

  const statsMap = buildPlayerStatsByFormat(info);
  for (const [format, stats] of statsMap.entries()) {
    await prisma.playerStatistics.upsert({
      where: {
        playerId_format: {
          playerId: player.id,
          format,
        },
      },
      update: stats,
      create: {
        playerId: player.id,
        format,
        ...stats,
      },
    });
  }

  return prisma.player.findUnique({
    where: { id: player.id },
    include: { statistics: true, team: true },
  });
}
