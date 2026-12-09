import Link from "next/link";
import { notFound } from "next/navigation";
import { MatchStatus } from "@prisma/client";
import { Globe2, Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { TeamLogo } from "@/components/TeamLogo";
import { FavouriteTeamButton } from "@/components/FavouriteTeamButton";
import { MatchScheduleCard } from "@/components/MatchScheduleCard";
import { CricketScoreCard } from "@/components/CricketScoreCard";
import { EmptyState } from "@/components/EmptyState";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";
import { getFavouriteTeamIds } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TeamDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, timeZone, unreadNotifications } = await getShellContext();

  const [team, favIds] = await Promise.all([
    prisma.team.findUnique({
      where: { id },
      include: {
        homeMatches: {
          include: {
            homeTeam: true,
            awayTeam: true,
            tournament: true,
            scores: { orderBy: { inningsNumber: "asc" } },
          },
          orderBy: { startTime: "desc" },
          take: 25,
        },
        awayMatches: {
          include: {
            homeTeam: true,
            awayTeam: true,
            tournament: true,
            scores: { orderBy: { inningsNumber: "asc" } },
          },
          orderBy: { startTime: "desc" },
          take: 25,
        },
      },
    }),
    getFavouriteTeamIds(user?.id),
  ]);

  if (!team) notFound();

  const isFavourite = favIds.includes(team.id);
  const allMatches = [...team.homeMatches, ...team.awayMatches].sort(
    (a, b) => b.startTime.getTime() - a.startTime.getTime()
  );

  const liveOrUpcoming = allMatches
    .filter((m) => m.status === MatchStatus.LIVE || m.status === MatchStatus.UPCOMING)
    .sort((a, b) => a.startTime.getTime() - b.startTime.getTime());

  const completed = allMatches.filter((m) => m.status === MatchStatus.COMPLETED);

  // Derive tournaments this team participated in
  const tournamentMap = new Map<string, { id: string; name: string }>();
  for (const m of allMatches) {
    if (m.tournament) tournamentMap.set(m.tournament.id, m.tournament);
  }

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <section className="glass-card mb-8 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <TeamLogo
              name={team.name}
              shortName={team.shortName}
              logo={team.logo}
              size="lg"
            />
            <div>
              <h1 className="text-2xl font-bold text-white sm:text-3xl">
                {team.name}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                {team.shortName && (
                  <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-sky-300">
                    {team.shortName}
                  </span>
                )}
                {team.country && (
                  <span className="inline-flex items-center gap-1">
                    <Globe2 className="h-3.5 w-3.5 text-emerald-400" />
                    {team.country}
                  </span>
                )}
              </div>
            </div>
          </div>

          <FavouriteTeamButton
            teamId={team.id}
            initialFollowing={isFavourite}
            isAuthenticated={Boolean(user)}
          />
        </div>

        {/* Team Statistics & Rankings */}
        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-800 pt-5 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
            <div className="text-[11px] uppercase text-slate-500">Tracked Matches</div>
            <div className="mt-1 font-mono text-lg font-bold text-white">
              {allMatches.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
            <div className="text-[11px] uppercase text-slate-500">Completed</div>
            <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
              {completed.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
            <div className="text-[11px] uppercase text-slate-500">Upcoming / Live</div>
            <div className="mt-1 font-mono text-lg font-bold text-sky-300">
              {liveOrUpcoming.length}
            </div>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-3 text-center">
            <div className="text-[11px] uppercase text-slate-500">ICC Rank (T20/ODI/Test)</div>
            <div className="mt-1 font-mono text-sm font-bold text-amber-300">
              {team.rankingT20 || team.rankingOdi || team.rankingTest
                ? `${team.rankingT20 ?? "-"} / ${team.rankingOdi ?? "-"} / ${team.rankingTest ?? "-"}`
                : "Unavailable"}
            </div>
          </div>
        </div>

        {tournamentMap.size > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-400 mr-1">
              Tournaments:
            </span>
            {Array.from(tournamentMap.values()).map((tr) => (
              <Link
                key={tr.id}
                href={`/tournaments/${tr.id}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/90 px-2.5 py-1 text-xs text-amber-300 hover:bg-slate-800"
              >
                <Trophy className="h-3 w-3" />
                {tr.name}
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section>
          <h2 className="mb-4 text-lg font-bold text-white">
            Live &amp; Upcoming Matches
          </h2>
          {liveOrUpcoming.length > 0 ? (
            <div className="space-y-3">
              {liveOrUpcoming.map((m) => (
                <MatchScheduleCard key={m.id} match={m} timeZone={timeZone} showCountdown />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No upcoming matches scheduled"
              description={`No upcoming fixtures found for ${team.name} in the synced schedule.`}
            />
          )}
        </section>

        <section>
          <h2 className="mb-4 text-lg font-bold text-white">
            Recent Performances &amp; Results
          </h2>
          {completed.length > 0 ? (
            <div className="space-y-4">
              {completed.slice(0, 6).map((m) => (
                <CricketScoreCard key={m.id} match={m} timeZone={timeZone} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No completed results yet"
              description={`Completed matches for ${team.name} will appear here after API sync.`}
            />
          )}
        </section>
      </div>
    </AppShell>
  );
}
