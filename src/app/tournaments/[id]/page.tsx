import { notFound } from "next/navigation";
import { Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { PointsTable } from "@/components/PointsTable";
import { MatchScheduleCard } from "@/components/MatchScheduleCard";
import { TeamLogo } from "@/components/TeamLogo";
import { EmptyState } from "@/components/EmptyState";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";
import { syncTournamentDetails } from "@/lib/cricket-api/sync-service";
import type { NormalizedScorecardInning } from "@/lib/cricket-api/types";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function TournamentDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();

  await syncTournamentDetails(id);

  const tournament = await prisma.tournament.findUnique({
    where: { id },
    include: {
      matches: {
        include: {
          homeTeam: true,
          awayTeam: true,
          tournament: true,
          scores: { orderBy: { inningsNumber: "asc" } },
        },
        orderBy: { startTime: "asc" },
      },
      standings: {
        orderBy: [{ points: "desc" }, { netRunRate: "desc" }],
      },
    },
  });

  if (!tournament) notFound();

  // Derive participating teams from matches & standings
  const teamMap = new Map<
    string,
    { id: string; name: string; shortName: string | null; logo: string | null }
  >();
  for (const m of tournament.matches) {
    teamMap.set(m.homeTeam.id, m.homeTeam);
    teamMap.set(m.awayTeam.id, m.awayTeam);
  }

  // Aggregate top run scorers and wicket takers from synced scorecards in this tournament
  const runLeaders = new Map<string, number>();
  const wicketLeaders = new Map<string, number>();
  for (const m of tournament.matches) {
    if (!Array.isArray(m.scorecardJson)) continue;
    const sc = m.scorecardJson as unknown as NormalizedScorecardInning[];
    for (const inn of sc) {
      for (const b of inn.batting || []) {
        runLeaders.set(b.name, (runLeaders.get(b.name) ?? 0) + b.runs);
      }
      for (const bw of inn.bowling || []) {
        wicketLeaders.set(bw.name, (wicketLeaders.get(bw.name) ?? 0) + bw.wickets);
      }
    }
  }

  const topBatters = Array.from(runLeaders.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const topBowlers = Array.from(wicketLeaders.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <section className="glass-card mb-8 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-400" />
              {tournament.season && (
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-mono text-sky-300">
                  Season {tournament.season}
                </span>
              )}
              {tournament.format && (
                <span className="rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-300">
                  {tournament.format}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {tournament.name}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              {tournament.matches.length} synced match
              {tournament.matches.length === 1 ? "" : "es"} • {teamMap.size} participating team
              {teamMap.size === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        {teamMap.size > 0 && (
          <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-800 pt-5">
            {Array.from(teamMap.values()).map((team) => (
              <Link
                key={team.id}
                href={`/teams/${team.id}`}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 px-3 py-2 text-xs font-semibold text-white hover:border-sky-500/40"
              >
                <TeamLogo
                  name={team.name}
                  shortName={team.shortName}
                  logo={team.logo}
                  size="sm"
                />
                <span>{team.name}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Points Table */}
      <section className="mb-10">
        <h2 className="mb-4 text-lg font-bold text-white">Points Table &amp; Standings</h2>
        <PointsTable standings={tournament.standings} />
      </section>

      {/* Tournament Leaders */}
      <section className="mb-10 grid gap-6 md:grid-cols-2">
        <div className="glass-card rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-sky-400">
            Top Run Scorers (Synced Scorecards)
          </h3>
          {topBatters.length > 0 ? (
            <ul className="divide-y divide-slate-800/70 text-sm">
              {topBatters.map(([name, runs]) => (
                <li key={name} className="flex items-center justify-between py-2">
                  <span className="text-white">{name}</span>
                  <span className="font-mono font-bold text-sky-300">{runs} runs</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">
              Top scorer aggregates appear once match scorecards are synced for this tournament.
            </p>
          )}
        </div>

        <div className="glass-card rounded-2xl p-5">
          <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-emerald-400">
            Top Wicket Takers (Synced Scorecards)
          </h3>
          {topBowlers.length > 0 ? (
            <ul className="divide-y divide-slate-800/70 text-sm">
              {topBowlers.map(([name, wickets]) => (
                <li key={name} className="flex items-center justify-between py-2">
                  <span className="text-white">{name}</span>
                  <span className="font-mono font-bold text-emerald-300">
                    {wickets} wkts
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-slate-400">
              Top wicket-taker aggregates appear once match scorecards are synced for this tournament.
            </p>
          )}
        </div>
      </section>

      {/* Schedule & Results */}
      <section>
        <h2 className="mb-4 text-lg font-bold text-white">Tournament Schedule &amp; Results</h2>
        {tournament.matches.length > 0 ? (
          <div className="space-y-3">
            {tournament.matches.map((m) => (
              <MatchScheduleCard key={m.id} match={m} timeZone={timeZone} showCountdown />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No matches found for this series"
            description="Schedule details were not returned by the Cricket API for this series."
          />
        )}
      </section>
    </AppShell>
  );
}
