import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import { MatchStatus } from "@prisma/client";
import { AppShell } from "@/components/AppShell";
import { TeamCard } from "@/components/TeamCard";
import { LiveMatchCard } from "@/components/LiveMatchCard";
import { MatchScheduleCard } from "@/components/MatchScheduleCard";
import { CricketScoreCard } from "@/components/CricketScoreCard";
import { EmptyState } from "@/components/EmptyState";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function FavouriteTeamsPage() {
  const { user, timeZone, unreadNotifications } = await getShellContext();
  if (!user) redirect("/login");

  const favourites = await prisma.favouriteTeam.findMany({
    where: { userId: user.id },
    include: { team: true },
    orderBy: { createdAt: "desc" },
  });

  const teamIds = favourites.map((f) => f.teamId);

  const relatedMatches =
    teamIds.length > 0
      ? await prisma.match.findMany({
          where: {
            OR: [
              { homeTeamId: { in: teamIds } },
              { awayTeamId: { in: teamIds } },
            ],
          },
          include: {
            homeTeam: true,
            awayTeam: true,
            tournament: true,
            scores: { orderBy: { inningsNumber: "asc" } },
          },
          orderBy: { startTime: "asc" },
          take: 60,
        })
      : [];

  const liveMatches = relatedMatches.filter((m) => m.status === MatchStatus.LIVE);
  const upcomingMatches = relatedMatches.filter((m) => m.status === MatchStatus.UPCOMING);
  const completedMatches = relatedMatches
    .filter((m) => m.status === MatchStatus.COMPLETED)
    .sort((a, b) => b.startTime.getTime() - a.startTime.getTime());

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <Heart className="h-6 w-6 text-emerald-400" />
          Favourite Cricket Teams
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Your saved teams in PostgreSQL, prioritised across live scores and game-day alerts
        </p>
      </div>

      {favourites.length === 0 ? (
        <EmptyState
          title="No favourite teams saved yet"
          description="Follow any national or franchise cricket team to track their live matches, upcoming fixtures, and results in one place."
          actionLabel="Browse Teams"
          actionHref="/teams"
          icon={<Heart className="h-6 w-6" />}
        />
      ) : (
        <div className="space-y-10">
          <section>
            <h2 className="mb-4 text-lg font-bold text-white">Saved Teams</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {favourites.map((fav) => (
                <TeamCard
                  key={fav.id}
                  team={fav.team}
                  isFavourite
                  isAuthenticated
                />
              ))}
            </div>
          </section>

          <section>
            <h2 className="mb-4 text-lg font-bold text-white">
              Favourite Teams — Live Matches
            </h2>
            {liveMatches.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {liveMatches.map((m) => (
                  <LiveMatchCard key={m.id} match={m} isFavouriteMatch />
                ))}
              </div>
            ) : (
              <EmptyState
                title="None of your followed teams are live right now"
                description="When one of your followed teams starts playing, their live card appears here automatically."
              />
            )}
          </section>

          <div className="grid gap-8 lg:grid-cols-2">
            <section>
              <h2 className="mb-4 text-lg font-bold text-white">
                Upcoming Matches
              </h2>
              {upcomingMatches.length > 0 ? (
                <div className="space-y-3">
                  {upcomingMatches.slice(0, 8).map((m) => (
                    <MatchScheduleCard
                      key={m.id}
                      match={m}
                      timeZone={timeZone}
                      showCountdown
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No upcoming fixtures for followed teams"
                  description="Upcoming matches will populate after API schedule sync."
                />
              )}
            </section>

            <section>
              <h2 className="mb-4 text-lg font-bold text-white">
                Recent Results
              </h2>
              {completedMatches.length > 0 ? (
                <div className="space-y-4">
                  {completedMatches.slice(0, 6).map((m) => (
                    <CricketScoreCard key={m.id} match={m} timeZone={timeZone} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  title="No recent results yet"
                  description="Completed matches involving your favourite teams will appear here."
                />
              )}
            </section>
          </div>
        </div>
      )}
    </AppShell>
  );
}
