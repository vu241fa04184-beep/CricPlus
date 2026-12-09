import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchStatus } from "@prisma/client";
import { Award, CalendarClock, Coins, MapPin, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TeamLogo } from "@/components/TeamLogo";
import { FavouriteTeamButton } from "@/components/FavouriteTeamButton";
import { Scoreboard } from "@/components/Scoreboard";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";
import { getFavouriteTeamIds } from "@/lib/queries";
import { syncMatchScorecard } from "@/lib/cricket-api/sync-service";
import type { NormalizedScorecardInning } from "@/lib/cricket-api/types";
import { formatMatchDateTime } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export default async function MatchDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();

  await syncMatchScorecard(id);

  const [match, favIds] = await Promise.all([
    prisma.match.findUnique({
      where: { id },
      include: {
        homeTeam: true,
        awayTeam: true,
        tournament: true,
        scores: { orderBy: { inningsNumber: "asc" } },
      },
    }),
    getFavouriteTeamIds(user?.id),
  ]);

  if (!match) notFound();

  const favSet = new Set(favIds);
  const scorecardInnings = Array.isArray(match.scorecardJson)
    ? (match.scorecardJson as unknown as NormalizedScorecardInning[])
    : [];

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      {/* Match Hero Header */}
      <section className="glass-card mb-8 rounded-3xl p-6 sm:p-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold uppercase ${
                match.status === MatchStatus.LIVE
                  ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                  : match.status === MatchStatus.COMPLETED
                  ? "bg-slate-800 text-slate-200"
                  : "bg-sky-500/15 text-sky-300 border border-sky-500/30"
              }`}
            >
              {match.status === MatchStatus.LIVE && (
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
              {match.status}
            </span>
            <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-sky-300">
              {match.format}
            </span>
            {match.tournament && (
              <Link
                href={`/tournaments/${match.tournament.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-300 border border-amber-500/25 hover:bg-amber-500/20"
              >
                <Trophy className="h-3.5 w-3.5" />
                {match.tournament.name}
              </Link>
            )}
          </div>

          <span className="text-xs font-mono text-slate-400">
            Synced: {formatMatchDateTime(match.lastSyncedAt, timeZone)}
          </span>
        </div>

        <h1 className="text-xl font-bold text-white sm:text-2xl">
          {match.name || `${match.homeTeam.name} vs ${match.awayTeam.name}`}
        </h1>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          {[match.homeTeam, match.awayTeam].map((team) => {
            const teamScores = match.scores.filter(
              (s) =>
                s.teamId === team.id ||
                (s.inningLabel || "").toLowerCase().includes(team.name.toLowerCase())
            );
            return (
              <div
                key={team.id}
                className="flex items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <TeamLogo
                    name={team.name}
                    shortName={team.shortName}
                    logo={team.logo}
                    size="md"
                  />
                  <div className="min-w-0">
                    <Link
                      href={`/teams/${team.id}`}
                      className="block truncate text-base font-bold text-white hover:text-sky-400"
                    >
                      {team.name}
                    </Link>
                    <div className="mt-1">
                      <FavouriteTeamButton
                        teamId={team.id}
                        initialFollowing={favSet.has(team.id)}
                        isAuthenticated={Boolean(user)}
                        compact
                      />
                    </div>
                  </div>
                </div>

                <div className="text-right font-mono tabular-nums shrink-0">
                  {teamScores.length > 0 ? (
                    teamScores.map((s) => (
                      <div key={s.id} className="mb-1 last:mb-0">
                        <div className="text-lg font-bold text-white">
                          {s.runs}/{s.wickets}
                        </div>
                        <div className="text-xs text-slate-400">
                          {s.overs} ov • RR {s.runRate.toFixed(2)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">Yet to bat</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Summary & Metadata */}
        <div className="mt-6 grid gap-3 border-t border-slate-800 pt-5 text-xs text-slate-300 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-4 w-4 text-sky-400 shrink-0" />
            <div>
              <div className="text-slate-500">Start Time ({timeZone})</div>
              <div className="font-medium text-white">
                {formatMatchDateTime(match.startTime, timeZone)}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 text-emerald-400 shrink-0" />
            <div>
              <div className="text-slate-500">Venue</div>
              <div className="font-medium text-white">{match.venue || "Unavailable"}</div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Coins className="mt-0.5 h-4 w-4 text-amber-400 shrink-0" />
            <div>
              <div className="text-slate-500">Toss</div>
              <div className="font-medium text-white">
                {match.tossWinner
                  ? `${match.tossWinner} (${match.tossDecision || "elected"})`
                  : "Not yet available"}
              </div>
            </div>
          </div>

          <div className="flex items-start gap-2">
            <Award className="mt-0.5 h-4 w-4 text-pink-400 shrink-0" />
            <div>
              <div className="text-slate-500">Player of the Match</div>
              <div className="font-medium text-white">
                {match.playerOfTheMatch || "Pending / N/A"}
              </div>
            </div>
          </div>
        </div>

        {(match.resultText || match.statusText) && (
          <div className="mt-4 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-200">
            {match.resultText || match.statusText}
          </div>
        )}
      </section>

      {/* Full Scorecard */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-white">
          Full Match Scorecard ({match.format})
        </h2>
        <Scoreboard innings={scorecardInnings} />
      </section>
    </AppShell>
  );
}
