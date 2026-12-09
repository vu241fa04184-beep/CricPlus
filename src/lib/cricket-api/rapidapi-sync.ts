import { MatchFormat, MatchStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { computeRunRate } from "@/lib/timezone";
import {
  generateNotificationsForMatch,
  generateUpcomingTomorrowNotifications,
} from "@/lib/notifications";
import {
  rapidFetchCompetitionMatches,
  rapidFetchCompetitionStandings,
  rapidFetchCompetitions,
  rapidFetchIccRankings,
  rapidFetchMatchInfo,
  rapidFetchMatches,
  rapidFetchPlayerStats,
  rapidSearchPlayers,
  type RapidApiCompetition,
  type RapidApiMatch,
  type RapidApiPlayerItem,
} from "./rapidapi-client";
import type { NormalizedScorecardInning } from "./types";

function toNum(v: unknown): number {
  if (typeof v === "number" && !Number.isNaN(v)) return v;
  if (typeof v === "string") {
    const n = Number(v);
    if (!Number.isNaN(n)) return n;
  }
  return 0;
}

function normalizeRapidFormat(raw?: string): MatchFormat {
  const val = (raw || "").toLowerCase();
  if (val.includes("test") || val.includes("first")) return MatchFormat.TEST;
  if (val.includes("odi") || val.includes("list")) return MatchFormat.ODI;
  if (val.includes("t20") || val.includes("t10") || val.includes("tb10")) return MatchFormat.T20;
  return MatchFormat.OTHER;
}

function classifyRapidStatus(m: RapidApiMatch): MatchStatus {
  const note = `${m.status_str || ""} ${m.status_note || ""} ${m.live || ""}`.toLowerCase();
  if (note.includes("postponed") || note.includes("rescheduled")) {
    return MatchStatus.POSTPONED;
  }
  if (m.status === 4 || note.includes("cancelled") || note.includes("abandoned")) {
    return MatchStatus.CANCELLED;
  }
  if (m.status === 2 || note.includes("won by")) {
    return MatchStatus.COMPLETED;
  }
  if (m.status === 3) {
    return MatchStatus.LIVE;
  }
  return MatchStatus.UPCOMING;
}

function parseRapidStartTime(m: RapidApiMatch): Date {
  if (typeof m.timestamp_start === "number" && m.timestamp_start > 0) {
    return new Date(m.timestamp_start * 1000);
  }
  if (m.date_start) {
    const parsed = new Date(m.date_start.replace(" ", "T") + "Z");
    if (!Number.isNaN(parsed.getTime())) return parsed;
  }
  return new Date();
}

function parseScoreString(scoreStr?: string, oversVal?: string | number) {
  if (!scoreStr) return null;
  const part = scoreStr.split("&").pop()?.trim() || "";
  const [rRaw, wRaw] = part.split("/");
  const runs = toNum(rRaw);
  const wickets = wRaw !== undefined ? toNum(wRaw) : 10;
  const overs = toNum(oversVal);
  return { runs, wickets, overs };
}

async function upsertRapidTeam(team: {
  team_id: number | string;
  name: string;
  short_name?: string;
  logo_url?: string;
}) {
  const externalApiId = `rapid:team:${team.team_id}`;
  const cleanName = team.name?.trim() || "TBD";

  const existing = await prisma.team.findFirst({
    where: {
      OR: [
        { externalApiId },
        ...(cleanName !== "TBA" && cleanName !== "TBD"
          ? [{ name: { equals: cleanName, mode: "insensitive" as const } }]
          : []),
      ],
    },
  });

  if (existing) {
    return prisma.team.update({
      where: { id: existing.id },
      data: {
        shortName: existing.shortName || team.short_name || undefined,
        logo: team.logo_url || existing.logo || undefined,
      },
    });
  }

  return prisma.team.create({
    data: {
      externalApiId,
      name: cleanName,
      shortName: team.short_name || cleanName.slice(0, 3).toUpperCase(),
      logo: team.logo_url || null,
    },
  });
}

async function upsertRapidTournament(comp?: RapidApiCompetition) {
  if (!comp?.cid) return null;
  const externalApiId = `rapid:comp:${comp.cid}`;
  const startDate = comp.datestart ? new Date(comp.datestart) : null;
  const endDate = comp.dateend ? new Date(comp.dateend) : null;

  return prisma.tournament.upsert({
    where: { externalApiId },
    update: {
      name: comp.title.trim(),
      season: comp.season || null,
      format: comp.match_format ? normalizeRapidFormat(comp.match_format) : null,
      startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
      endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
      totalMatches: comp.total_matches ? toNum(comp.total_matches) : null,
    },
    create: {
      externalApiId,
      name: comp.title.trim(),
      season: comp.season || null,
      format: comp.match_format ? normalizeRapidFormat(comp.match_format) : null,
      startDate: startDate && !Number.isNaN(startDate.getTime()) ? startDate : null,
      endDate: endDate && !Number.isNaN(endDate.getTime()) ? endDate : null,
      totalMatches: comp.total_matches ? toNum(comp.total_matches) : null,
    },
  });
}

export async function upsertRapidMatch(apiMatch: RapidApiMatch) {
  const externalApiId = `rapid:${apiMatch.match_id}`;

  const [homeTeam, awayTeam, tournament, existing] = await Promise.all([
    upsertRapidTeam(apiMatch.teama),
    upsertRapidTeam(apiMatch.teamb),
    upsertRapidTournament(apiMatch.competition),
    prisma.match.findUnique({ where: { externalApiId } }),
  ]);

  const status = classifyRapidStatus(apiMatch);
  const format = normalizeRapidFormat(apiMatch.format_str);
  const startTime = parseRapidStartTime(apiMatch);
  const venue = apiMatch.venue
    ? [apiMatch.venue.name, apiMatch.venue.location, apiMatch.venue.country]
        .filter(Boolean)
        .join(", ")
    : existing?.venue ?? null;

  const statusText =
    apiMatch.status_note || apiMatch.live || apiMatch.result || apiMatch.status_str || null;
  const resultText =
    status === MatchStatus.COMPLETED ? apiMatch.result || apiMatch.status_note || statusText : null;

  let tossWinner: string | null = existing?.tossWinner ?? null;
  let tossDecision: string | null = existing?.tossDecision ?? null;
  if (apiMatch.toss?.winner) {
    tossWinner =
      String(apiMatch.toss.winner) === String(apiMatch.teama.team_id)
        ? homeTeam.name
        : String(apiMatch.toss.winner) === String(apiMatch.teamb.team_id)
        ? awayTeam.name
        : tossWinner;
    tossDecision =
      apiMatch.toss.decision === 1
        ? "bat"
        : apiMatch.toss.decision === 2
        ? "bowl"
        : tossDecision;
  }

  const saved = await prisma.match.upsert({
    where: { externalApiId },
    update: {
      name: apiMatch.title || `${homeTeam.name} vs ${awayTeam.name}`,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      tournamentId: tournament?.id ?? existing?.tournamentId ?? null,
      format,
      venue,
      startTime,
      status,
      statusText,
      tossWinner,
      tossDecision,
      resultText,
      currentInnings: apiMatch.latest_inning_number ?? existing?.currentInnings ?? null,
      matchStarted: status === MatchStatus.LIVE || status === MatchStatus.COMPLETED,
      matchEnded: status === MatchStatus.COMPLETED,
      lastSyncedAt: new Date(),
    },
    create: {
      externalApiId,
      name: apiMatch.title || `${homeTeam.name} vs ${awayTeam.name}`,
      homeTeamId: homeTeam.id,
      awayTeamId: awayTeam.id,
      tournamentId: tournament?.id ?? null,
      format,
      venue,
      startTime,
      status,
      statusText,
      tossWinner,
      tossDecision,
      resultText,
      currentInnings: apiMatch.latest_inning_number ?? null,
      matchStarted: status === MatchStatus.LIVE || status === MatchStatus.COMPLETED,
      matchEnded: status === MatchStatus.COMPLETED,
      lastSyncedAt: new Date(),
    },
  });

  // Upsert team summary scores from teama/teamb if full innings aren't present yet
  const scoreA = parseScoreString(apiMatch.teama.scores, apiMatch.teama.overs);
  const scoreB = parseScoreString(apiMatch.teamb.scores, apiMatch.teamb.overs);
  const summaryScores = [
    scoreA ? { team: homeTeam, ...scoreA, idx: 1 } : null,
    scoreB ? { team: awayTeam, ...scoreB, idx: 2 } : null,
  ].filter(Boolean) as Array<{
    team: { id: string; name: string };
    runs: number;
    wickets: number;
    overs: number;
    idx: number;
  }>;

  for (const s of summaryScores) {
    await prisma.score.upsert({
      where: {
        matchId_inningsNumber: { matchId: saved.id, inningsNumber: s.idx },
      },
      update: {
        teamId: s.team.id,
        inningLabel: `${s.team.name} Inning`,
        runs: s.runs,
        wickets: s.wickets,
        overs: s.overs,
        runRate: computeRunRate(s.runs, s.overs),
      },
      create: {
        matchId: saved.id,
        teamId: s.team.id,
        inningLabel: `${s.team.name} Inning`,
        runs: s.runs,
        wickets: s.wickets,
        overs: s.overs,
        runRate: computeRunRate(s.runs, s.overs),
        inningsNumber: s.idx,
      },
    });
  }

  await generateNotificationsForMatch({
    id: saved.id,
    name: saved.name,
    homeTeamId: homeTeam.id,
    awayTeamId: awayTeam.id,
    homeTeamName: homeTeam.name,
    awayTeamName: awayTeam.name,
    startTime: saved.startTime,
    status: saved.status,
    previousStatus: existing?.status ?? null,
    statusText: saved.statusText,
    resultText: saved.resultText,
    currentInnings: saved.currentInnings,
    previousInnings: existing?.currentInnings ?? null,
  });

  return saved;
}

export async function rapidSyncMatchesAndSchedules(mode: "live" | "full" = "live") {
  const startedAt = new Date();
  let totalSynced = 0;
  let creditsRemaining: number | undefined;

  try {
    const liveRes = await rapidFetchMatches(3, 30, 1);
    if (!liveRes.ok) {
      await prisma.syncLog.create({
        data: {
          syncType: mode === "live" ? "LIVE" : "FIXTURES",
          status: liveRes.rateLimited ? "SKIPPED" : "ERROR",
          recordsSynced: 0,
          apiCreditsRemaining: liveRes.creditsRemaining,
          errorMessage: liveRes.error,
          startedAt,
          completedAt: new Date(),
        },
      });
      return {
        ok: false,
        configured: true,
        recordsSynced: 0,
        creditsRemaining: liveRes.creditsRemaining,
        error: liveRes.error,
        lastSyncedAt: startedAt.toISOString(),
      };
    }

    creditsRemaining = liveRes.creditsRemaining;
    const allMatches = new Map<string, RapidApiMatch>();
    for (const m of liveRes.data?.items || []) {
      if (m?.match_id) allMatches.set(String(m.match_id), m);
    }

    if (mode === "full") {
      // Fetch today + next 4 days window (Today, Tomorrow, Upcoming) + recently completed
      const todayIso = new Date().toISOString().slice(0, 10);
      const plus4Iso = new Date(Date.now() + 4 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);
      const dateRange = `${todayIso}_${plus4Iso}`;

      const [windowRes, completedRes] = await Promise.all([
        rapidFetchMatches(undefined, 50, 1, dateRange),
        rapidFetchMatches(2, 20, 1),
      ]);
      creditsRemaining = completedRes.creditsRemaining ?? windowRes.creditsRemaining ?? creditsRemaining;

      for (const m of windowRes.data?.items || []) {
        if (m?.match_id) allMatches.set(String(m.match_id), m);
      }
      for (const m of completedRes.data?.items || []) {
        if (m?.match_id) allMatches.set(String(m.match_id), m);
      }
    }

    for (const m of allMatches.values()) {
      await upsertRapidMatch(m);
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
    const message = error instanceof Error ? error.message : "RapidAPI sync failure";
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

export async function rapidSyncMatchScorecard(matchId: string) {
  const match = await prisma.match.findUnique({ where: { id: matchId } });
  if (!match || !match.externalApiId.startsWith("rapid:")) return match;

  const isFresh =
    match.scorecardJson !== null &&
    (match.status === MatchStatus.COMPLETED ||
      Date.now() - match.lastSyncedAt.getTime() < 25_000);
  if (isFresh) return match;

  const rapidId = match.externalApiId.replace("rapid:", "");
  const infoRes = await rapidFetchMatchInfo(rapidId);
  if (!infoRes.ok || !infoRes.data) return match;

  const info = infoRes.data;
  await upsertRapidMatch(info);

  const sc = info.scorecard || info;
  const inningsList = info.scorecard?.innings || [];

  const normalizedScorecard: NormalizedScorecardInning[] = inningsList.map((inn) => ({
    title: inn.name || `Innings ${inn.number}`,
    batting: (inn.batsmen || []).map((b) => ({
      name: b.name || "Unknown Batter",
      dismissal: b.how_out || "not out",
      runs: toNum(b.runs),
      balls: toNum(b.balls_faced),
      fours: toNum(b.fours),
      sixes: toNum(b.sixes),
      strikeRate: toNum(b.strike_rate),
    })),
    bowling: (inn.bowlers || []).map((bw) => ({
      name: bw.name || "Unknown Bowler",
      overs: toNum(bw.overs),
      maidens: toNum(bw.maidens),
      runs: toNum(bw.runs_conceded),
      wickets: toNum(bw.wickets),
      noBalls: toNum(bw.noballs),
      wides: toNum(bw.wides),
      economy: toNum(bw.econ),
    })),
    extras: inn.extra_runs
      ? {
          total: toNum(inn.extra_runs.total),
          byes: toNum(inn.extra_runs.byes),
          legByes: toNum(inn.extra_runs.legbyes),
          wides: toNum(inn.extra_runs.wides),
          noBalls: toNum(inn.extra_runs.noballs),
          penalty: toNum(inn.extra_runs.penalty),
        }
      : undefined,
    fallOfWickets: (inn.fows || []).map(
      (f) => `${f.score_at_dismissal ?? ""}/${f.name ?? ""} (${f.overs_at_dismissal ?? ""} ov)`
    ),
  }));

  // Also sync exact inning scores when full innings array is present
  for (const inn of inningsList) {
    const parsed = parseScoreString(inn.scores, inn.scores_full?.match(/\(([\d.]+)/)?.[1]);
    const team = inn.batting_team_id
      ? await prisma.team.findUnique({
          where: { externalApiId: `rapid:team:${inn.batting_team_id}` },
        })
      : null;

    if (parsed) {
      await prisma.score.upsert({
        where: {
          matchId_inningsNumber: { matchId: match.id, inningsNumber: inn.number },
        },
        update: {
          teamId: team?.id ?? null,
          inningLabel: inn.name,
          runs: parsed.runs,
          wickets: parsed.wickets,
          overs: parsed.overs,
          runRate: computeRunRate(parsed.runs, parsed.overs),
        },
        create: {
          matchId: match.id,
          teamId: team?.id ?? null,
          inningLabel: inn.name,
          runs: parsed.runs,
          wickets: parsed.wickets,
          overs: parsed.overs,
          runRate: computeRunRate(parsed.runs, parsed.overs),
          inningsNumber: inn.number,
        },
      });
    }
  }

  const potmRaw = sc.man_of_the_match ?? info.man_of_the_match;
  const playerOfTheMatch =
    typeof potmRaw === "string" ? potmRaw : potmRaw?.name || match.playerOfTheMatch;

  const liveScore = info.live_data?.live_score;
  const targetScore = liveScore?.target ? toNum(liveScore.target) : match.targetScore;
  const requiredRunRate =
    liveScore?.required_runrate && toNum(liveScore.required_runrate) > 0
      ? toNum(liveScore.required_runrate)
      : match.requiredRunRate;

  return prisma.match.update({
    where: { id: match.id },
    data: {
      playerOfTheMatch: playerOfTheMatch || null,
      targetScore,
      requiredRunRate,
      scorecardJson:
        normalizedScorecard.length > 0
          ? (normalizedScorecard as unknown as Prisma.InputJsonValue)
          : match.scorecardJson ?? Prisma.JsonNull,
      lastSyncedAt: new Date(),
    },
  });
}

export async function rapidSyncSeriesAndStandings(search?: string) {
  const startedAt = new Date();
  let totalSynced = 0;

  try {
    const year = new Date().getUTCFullYear();
    const compRes = await rapidFetchCompetitions(year, 25);
    if (!compRes.ok || !compRes.data) {
      return {
        ok: false,
        configured: true,
        recordsSynced: 0,
        error: compRes.error || "Unable to fetch competitions",
        lastSyncedAt: startedAt.toISOString(),
      };
    }

    let items = compRes.data.items || [];
    if (search) {
      const q = search.toLowerCase();
      items = items.filter((c) => c.title.toLowerCase().includes(q));
    }

    // Prioritize live/upcoming competitions first
    const ordered = [...items].sort((a, b) => {
      const score = (s?: string) => (s === "live" ? 2 : s === "fixture" ? 1 : 0);
      return score(b.status) - score(a.status);
    });

    for (const comp of ordered.slice(0, 15)) {
      const tournament = await upsertRapidTournament(comp);
      if (tournament) {
        totalSynced++;
        if (totalSynced <= 3 && String(comp.standing_available) === "1") {
          await rapidSyncCompetitionStandings(tournament.id, comp.cid);
        }
      }
    }

    // Also update ICC team rankings if provided
    const ranksRes = await rapidFetchIccRankings();
    const teamRanks = ranksRes.data?.ranks?.teams;
    if (teamRanks) {
      for (const [fmt, rows] of Object.entries(teamRanks)) {
        for (const row of rows || []) {
          if (!row.team) continue;
          const team = await prisma.team.findFirst({
            where: {
              OR: [
                { name: { equals: row.team, mode: "insensitive" } },
                { shortName: { equals: row.team, mode: "insensitive" } },
              ],
            },
          });
          if (!team) continue;
          const rankVal = toNum(row.rank);
          if (rankVal <= 0) continue;
          const lower = fmt.toLowerCase();
          await prisma.team.update({
            where: { id: team.id },
            data: {
              ...(lower.includes("test") ? { rankingTest: rankVal } : {}),
              ...(lower.includes("odi") ? { rankingOdi: rankVal } : {}),
              ...(lower.includes("t20") ? { rankingT20: rankVal } : {}),
            },
          });
        }
      }
    }

    await prisma.syncLog.create({
      data: {
        syncType: "STANDINGS",
        status: "SUCCESS",
        recordsSynced: totalSynced,
        apiCreditsRemaining: compRes.creditsRemaining,
        startedAt,
        completedAt: new Date(),
      },
    });

    return {
      ok: true,
      configured: true,
      recordsSynced: totalSynced,
      creditsRemaining: compRes.creditsRemaining,
      lastSyncedAt: new Date().toISOString(),
    };
  } catch (error) {
    return {
      ok: false,
      configured: true,
      recordsSynced: totalSynced,
      error: error instanceof Error ? error.message : "Failed syncing competitions",
      lastSyncedAt: new Date().toISOString(),
    };
  }
}

export async function rapidSyncCompetitionStandings(
  tournamentId: string,
  cid: string | number
) {
  const res = await rapidFetchCompetitionStandings(cid);
  if (!res.ok || !res.data?.standings) return;

  let pos = 1;
  for (const group of res.data.standings) {
    for (const row of group.standings || []) {
      const teamName = row.team?.title || "";
      if (!teamName) continue;

      const team = await upsertRapidTeam({
        team_id: row.team?.tid || row.team_id || teamName,
        name: teamName,
        short_name: row.team?.abbr,
        logo_url: row.team?.logo_url || row.team?.thumb_url,
      });

      const nrr =
        row.netrr !== undefined && row.netrr !== null && row.netrr !== ""
          ? Number(row.netrr)
          : null;

      await prisma.tournamentStanding.upsert({
        where: {
          tournamentId_teamName: { tournamentId, teamName },
        },
        update: {
          teamId: team.id,
          teamShortName: row.team?.abbr || team.shortName,
          teamLogo: row.team?.logo_url || team.logo,
          matchesPlayed: toNum(row.played),
          wins: toNum(row.win),
          losses: toNum(row.loss),
          ties: toNum(row.draw),
          noResults: toNum(row.nr),
          points: toNum(row.points),
          netRunRate: nrr !== null && !Number.isNaN(nrr) ? nrr : null,
          position: pos,
        },
        create: {
          tournamentId,
          teamId: team.id,
          teamName,
          teamShortName: row.team?.abbr || team.shortName,
          teamLogo: row.team?.logo_url || team.logo,
          matchesPlayed: toNum(row.played),
          wins: toNum(row.win),
          losses: toNum(row.loss),
          ties: toNum(row.draw),
          noResults: toNum(row.nr),
          points: toNum(row.points),
          netRunRate: nrr !== null && !Number.isNaN(nrr) ? nrr : null,
          position: pos,
        },
      });
      pos++;
    }
  }
}

export async function rapidSyncTournamentDetails(tournamentId: string) {
  const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
  if (!tournament || !tournament.externalApiId.startsWith("rapid:comp:")) return null;

  const cid = tournament.externalApiId.replace("rapid:comp:", "");
  const matchesRes = await rapidFetchCompetitionMatches(cid);
  if (matchesRes.ok && matchesRes.data?.items) {
    for (const m of matchesRes.data.items.slice(0, 30)) {
      await upsertRapidMatch(m);
    }
  }

  await rapidSyncCompetitionStandings(tournament.id, cid);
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

async function upsertRapidPlayerBasic(p: RapidApiPlayerItem) {
  const externalApiId = `rapid:player:${p.pid}`;
  return prisma.player.upsert({
    where: { externalApiId },
    update: {
      name: p.title,
      country: p.nationality || p.country || undefined,
      role: p.playing_role || undefined,
      battingStyle: p.batting_style || undefined,
      bowlingStyle: p.bowling_style || undefined,
      dateOfBirth: p.birthdate || undefined,
      placeOfBirth: p.birthplace || undefined,
      image: p.profile_image || p.thumb_url || p.logo_url || undefined,
    },
    create: {
      externalApiId,
      name: p.title,
      country: p.nationality || p.country || null,
      role: p.playing_role || null,
      battingStyle: p.batting_style || null,
      bowlingStyle: p.bowling_style || null,
      dateOfBirth: p.birthdate || null,
      placeOfBirth: p.birthplace || null,
      image: p.profile_image || p.thumb_url || p.logo_url || null,
    },
  });
}

export async function rapidSearchAndSyncPlayers(query: string) {
  const res = await rapidSearchPlayers(query);
  if (!res.ok || !res.data?.items) {
    return { ok: false, configured: true, count: 0, error: res.error };
  }

  let count = 0;
  for (const p of res.data.items.slice(0, 20)) {
    if (!p?.pid || !p?.title) continue;
    await upsertRapidPlayerBasic(p);
    count++;
  }

  return { ok: true, configured: true, count };
}

export async function rapidSyncPlayerDetails(playerId: string) {
  const player = await prisma.player.findUnique({
    where: { id: playerId },
    include: { statistics: true, team: true },
  });
  if (!player || !player.externalApiId.startsWith("rapid:player:")) return player;

  if (
    player.statistics.length > 0 &&
    Date.now() - player.updatedAt.getTime() < 60 * 60 * 1000
  ) {
    return player;
  }

  const pid = player.externalApiId.replace("rapid:player:", "");
  const res = await rapidFetchPlayerStats(pid);
  if (!res.ok || !res.data) return player;

  const p = res.data.player;
  const matchedTeam = p.nationality
    ? await prisma.team.findFirst({
        where: { name: { equals: p.nationality, mode: "insensitive" } },
      })
    : null;

  await prisma.player.update({
    where: { id: player.id },
    data: {
      name: p.title || player.name,
      country: p.nationality || p.country || player.country,
      role: p.playing_role || player.role,
      battingStyle: p.batting_style || player.battingStyle,
      bowlingStyle: p.bowling_style || player.bowlingStyle,
      dateOfBirth: p.birthdate || player.dateOfBirth,
      placeOfBirth: p.birthplace || player.placeOfBirth,
      image: p.profile_image || p.thumb_url || player.image,
      teamId: matchedTeam?.id ?? player.teamId,
    },
  });

  const formats = new Set<string>([
    ...Object.keys(res.data.batting || {}),
    ...Object.keys(res.data.bowling || {}),
  ]);

  for (const fmt of formats) {
    const bat = res.data.batting?.[fmt];
    const bowl = res.data.bowling?.[fmt];
    const fmtUpper = fmt.toUpperCase();

    await prisma.playerStatistics.upsert({
      where: { playerId_format: { playerId: player.id, format: fmtUpper } },
      update: {
        matches: Math.max(toNum(bat?.matches), toNum(bowl?.matches)),
        innings: toNum(bat?.innings),
        runs: toNum(bat?.runs),
        highScore: bat?.highest !== undefined ? String(bat.highest) : null,
        average: toNum(bat?.average),
        strikeRate: toNum(bat?.strike),
        centuries: toNum(bat?.run100),
        halfCenturies: toNum(bat?.run50),
        wickets: toNum(bowl?.wickets),
        bowlingAverage: toNum(bowl?.average),
        economy: toNum(bowl?.econ),
        bestBowling: bowl?.bestinning || bowl?.bestmatch || null,
      },
      create: {
        playerId: player.id,
        format: fmtUpper,
        matches: Math.max(toNum(bat?.matches), toNum(bowl?.matches)),
        innings: toNum(bat?.innings),
        runs: toNum(bat?.runs),
        highScore: bat?.highest !== undefined ? String(bat.highest) : null,
        average: toNum(bat?.average),
        strikeRate: toNum(bat?.strike),
        centuries: toNum(bat?.run100),
        halfCenturies: toNum(bat?.run50),
        wickets: toNum(bowl?.wickets),
        bowlingAverage: toNum(bowl?.average),
        economy: toNum(bowl?.econ),
        bestBowling: bowl?.bestinning || bowl?.bestmatch || null,
      },
    });
  }

  return prisma.player.findUnique({
    where: { id: player.id },
    include: { statistics: true, team: true },
  });
}
