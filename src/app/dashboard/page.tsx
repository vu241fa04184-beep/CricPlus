import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Calendar,
  CalendarClock,
  Heart,
  Radio,
  Trophy,
  UserRound,
} from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { CategorizedMatches } from "@/components/CategorizedMatches";
import { MatchScheduleCard } from "@/components/MatchScheduleCard";
import { CricketScoreCard } from "@/components/CricketScoreCard";
import { TeamCard } from "@/components/TeamCard";
import { TournamentCard } from "@/components/TournamentCard";
import { PlayerCard } from "@/components/PlayerCard";
import { EmptyState } from "@/components/EmptyState";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";
import { queryMatches } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();
  if (!user) redirect("/login");

  const [
    liveRes,
    todayRes,
    tomorrowRes,
    upcomingRes,
    completedRes,
    favourites,
    tournaments,
    players,
  ] = await Promise.all([
    queryMatches({ userId: user.id, timeZone, bucket: "live", limit: 6 }),
    queryMatches({ userId: user.id, timeZone, bucket: "today", limit: 6 }),
    queryMatches({ userId: user.id, timeZone, bucket: "tomorrow", limit: 6 }),
    queryMatches({ userId: user.id, timeZone, bucket: "upcoming", limit: 6 }),
    queryMatches({ userId: user.id, timeZone, bucket: "completed", limit: 6 }),
    prisma.favouriteTeam.findMany({
      where: { userId: user.id },
      include: { team: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.tournament.findMany({
      include: { _count: { select: { matches: true, standings: true } } },
      orderBy: [{ startDate: "desc" }, { updatedAt: "desc" }],
      take: 6,
    }),
    prisma.player.findMany({
      include: { statistics: { take: 1 } },
      orderBy: { updatedAt: "desc" },
      take: 4,
    }),
  ]);

  const favIds = favourites.map((f) => f.teamId);

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync />

      {/* Welcome Header */}
      <section className="mb-8 glass-card rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
              Personalised Cricket Command Center
            </p>
            <h1 className="mt-1 text-2xl font-bold text-white sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Timezone: <span className="font-mono text-sky-300">{timeZone}</span> • Following{" "}
              <span className="font-semibold text-white">{favourites.length}</span>{" "}
              cricket team{favourites.length === 1 ? "" : "s"}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Live Now", value: liveRes.total, href: "/live", color: "text-emerald-400" },
              { label: "Today", value: todayRes.total, href: "/today", color: "text-sky-400" },
              { label: "Tomorrow", value: tomorrowRes.total, href: "/tomorrow", color: "text-amber-300" },
              { label: "Following", value: favourites.length, href: "/favourites", color: "text-pink-400" },
            ].map((stat) => (
              <Link
                key={stat.label}
                href={stat.href}
                className="rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-center transition hover:border-sky-500/40"
              >
                <div className={`font-mono text-xl font-bold ${stat.color}`}>{stat.value}</div>
                <div className="text-[11px] font-medium text-slate-400">{stat.label}</div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Live Matches */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Radio className="h-5 w-5 text-emerald-400 animate-pulse" />
            Live Cricket Matches
          </h2>
          <Link href="/live" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
            Live Center <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {liveRes.items.length > 0 ? (
          <CategorizedMatches
            matches={liveRes.items}
            favouriteTeamIds={favIds}
            variant="live-row"
          />
        ) : (
          <EmptyState
            title="No matches currently live"
            description={
              syncStatus.apiConfigured
                ? "No cricket fixtures are actively in progress right now. Live scores appear here automatically when a match begins."
                : "Configure CRICAPI_KEY in .env to stream live cricket scores automatically."
            }
            actionLabel="Check Today's Schedule"
            actionHref="/today"
          />
        )}
      </section>

      {/* Today & Tomorrow */}
      <section className="mb-10 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Calendar className="h-5 w-5 text-sky-400" />
              Today&apos;s Matches
            </h2>
            <Link href="/today" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {todayRes.items.length > 0 ? (
            <CategorizedMatches matches={todayRes.items} timeZone={timeZone} />
          ) : (
            <EmptyState
              title="No fixtures scheduled today"
              description={`No matches scheduled for ${todayRes.todayKey} (${timeZone}).`}
            />
          )}
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <CalendarClock className="h-5 w-5 text-emerald-400" />
              Tomorrow&apos;s Matches
            </h2>
            <Link href="/tomorrow" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {tomorrowRes.items.length > 0 ? (
            <CategorizedMatches
              matches={tomorrowRes.items}
              timeZone={timeZone}
              showCountdown
            />
          ) : (
            <EmptyState
              title="No fixtures scheduled tomorrow"
              description={`No matches scheduled for ${tomorrowRes.tomorrowKey} (${timeZone}).`}
            />
          )}
        </div>
      </section>

      {/* Favourite Teams */}
      <section className="mb-10">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold text-white">
            <Heart className="h-5 w-5 text-emerald-400" />
            Your Favourite Teams
          </h2>
          <Link href="/teams" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
            Browse Teams <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        {favourites.length > 0 ? (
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
        ) : (
          <EmptyState
            title="You haven't followed any cricket teams yet"
            description="Follow national or franchise teams to prioritize their live scores and get game-day alerts."
            actionLabel="Explore Cricket Teams"
            actionHref="/teams"
            icon={<Heart className="h-6 w-6" />}
          />
        )}
      </section>

      {/* Upcoming & Recently Completed */}
      <section className="mb-10 grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Upcoming Fixtures</h2>
            <Link href="/upcoming" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              Filter Schedule <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {upcomingRes.items.length > 0 ? (
            <div className="space-y-3">
              {upcomingRes.items.slice(0, 4).map((m) => (
                <MatchScheduleCard key={m.id} match={m} timeZone={timeZone} showCountdown />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No upcoming fixtures synced"
              description="Upcoming international and domestic matches will appear automatically after API sync."
            />
          )}
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-white">Latest Match Results</h2>
            <Link href="/upcoming" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              All Results <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {completedRes.items.length > 0 ? (
            <div className="grid gap-4">
              {completedRes.items.slice(0, 3).map((m) => (
                <CricketScoreCard key={m.id} match={m} timeZone={timeZone} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No recent results yet"
              description="Completed cricket match scorecards and winners will appear automatically as matches conclude."
            />
          )}
        </div>
      </section>

      {/* Popular Tournaments & Player Stats Quick Access */}
      <section className="grid gap-8 lg:grid-cols-2">
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <Trophy className="h-5 w-5 text-amber-400" />
              Cricket Tournaments
            </h2>
            <Link href="/tournaments" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              All Series <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {tournaments.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {tournaments.slice(0, 4).map((t) => (
                <TournamentCard key={t.id} tournament={t} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="No tournaments synced yet"
              description="IPL, ICC World Cups, Asia Cup, and international series populate automatically from CricketData.org."
              actionLabel="Go to Tournaments"
              actionHref="/tournaments"
            />
          )}
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-white">
              <UserRound className="h-5 w-5 text-sky-400" />
              Player Statistics
            </h2>
            <Link href="/players" className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300">
              Player Directory <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {players.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {players.map((p) => (
                <PlayerCard key={p.id} player={p} />
              ))}
            </div>
          ) : (
            <EmptyState
              title="Search Cricket Players"
              description="Open the Player Directory to search international & franchise cricketers and view live career batting and bowling stats."
              actionLabel="Search Players"
              actionHref="/players"
              icon={<UserRound className="h-6 w-6" />}
            />
          )}
        </div>
      </section>
    </AppShell>
  );
}
