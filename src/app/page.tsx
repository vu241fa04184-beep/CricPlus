import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Bell,
  CalendarClock,
  Heart,
  Radio,
  ShieldCheck,
  Trophy,
  UserRound,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { queryMatches, getSyncStatusSummary } from "@/lib/queries";
import { CategorizedMatches, LiveMatchesRow } from "@/components/CategorizedMatches";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const [user, liveData, todayData, upcomingData, completedData, syncStatus] =
    await Promise.all([
      getCurrentUser(),
      queryMatches({ bucket: "live", limit: 20 }),
      queryMatches({ bucket: "today", limit: 20 }),
      queryMatches({ bucket: "upcoming", limit: 20 }),
      queryMatches({ bucket: "completed", limit: 12 }),
      getSyncStatusSummary(),
    ]);

  const timeZone = user?.timezone || DEFAULT_TIMEZONE;
  const showcaseMatches = [
    ...liveData.items,
    ...todayData.items.filter((t) => !liveData.items.some((l) => l.id === t.id)),
    ...upcomingData.items.filter(
      (u) =>
        !liveData.items.some((l) => l.id === u.id) &&
        !todayData.items.some((t) => t.id === u.id)
    ),
    ...completedData.items,
  ].slice(0, 30);

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100">
      <header className="border-b border-sky-500/15 bg-[#060a15]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-slate-950">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <span className="text-base font-bold text-white">CricPulse</span>
              <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-300 border border-emerald-500/30">
                Cricket Only
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-5 text-xs font-semibold text-slate-300">
            <Link href="/live" className="hover:text-sky-400">Live Scores</Link>
            <Link href="/today" className="hover:text-sky-400">Today</Link>
            <Link href="/tomorrow" className="hover:text-sky-400">Tomorrow</Link>
            <Link href="/tournaments" className="hover:text-sky-400">Tournaments</Link>
            <Link href="/teams" className="hover:text-sky-400">Teams</Link>
            <Link href="/players" className="hover:text-sky-400">Players</Link>
          </nav>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-xl bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-400"
              >
                Open Dashboard <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  className="rounded-xl border border-sky-500/30 px-4 py-2 text-sm font-semibold text-sky-300 transition hover:bg-sky-500/10"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  className="rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:opacity-90"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6">
          <div className="glass-card rounded-3xl p-6 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-4 max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold text-emerald-300">
                  <Radio className="h-3.5 w-3.5 animate-pulse" />
                  Automatic Live Cricket Synchronization
                </div>
                <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
                  Every Live Over, Fixture &amp; Scorecard in{" "}
                  <span className="bg-gradient-to-r from-sky-400 to-emerald-400 bg-clip-text text-transparent">
                    Real Time
                  </span>
                </h1>
                <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
                  Track International Tests, ODIs, T20Is, Under-19 tours, IPL, and global franchise leagues with live PostgreSQL sync, team follow alerts, and full innings scorecards.
                </p>
              </div>

              <div className="flex flex-col gap-3 shrink-0">
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 px-6 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-sky-500/25 transition hover:bg-sky-400"
                >
                  {user ? "Go to Cricket Dashboard" : "Create Free Account"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/live"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-900/80 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-sky-500/40"
                >
                  <Radio className="h-4 w-4 text-emerald-400" />
                  Full Live Center ({liveData.items.length} Live)
                </Link>
                <div className="text-center text-[11px] text-slate-400">
                  {syncStatus.providerLabel || "Cricket API"} •{" "}
                  <strong className={syncStatus.apiConfigured ? "text-emerald-400" : "text-amber-300"}>
                    {syncStatus.apiConfigured ? "Connected" : "Awaiting API Key"}
                  </strong>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Matches in a Horizontal Row */}
        <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 border border-emerald-500/35">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Now
              </span>
              <h2 className="text-xl font-bold text-white">
                Live Cricket Matches ({liveData.items.length})
              </h2>
            </div>
            <Link
              href="/live"
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
            >
              View All Live <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {liveData.items.length > 0 ? (
            <LiveMatchesRow matches={liveData.items} />
          ) : (
            <div className="glass-card rounded-2xl p-6 text-center text-sm text-slate-400">
              No cricket matches are live right this moment. Check the categorized schedules below.
            </div>
          )}
        </section>

        {/* Line-Wise Categorized Cricket Sections: International, Under-19, Leagues, Domestic */}
        {showcaseMatches.length > 0 && (
          <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-white">
                  Cricket Matches by Category
                </h2>
                <p className="text-xs text-slate-400">
                  Organized line-by-line across International, Under-19, T20 Leagues, and Domestic series
                </p>
              </div>
              <Link
                href="/upcoming"
                className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
              >
                Filter All Fixtures <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <CategorizedMatches
              matches={showcaseMatches}
              timeZone={timeZone}
              variant="scorecard-row"
            />
          </section>
        )}

        {/* Feature Grid */}
        <section className="border-t border-slate-800/80 bg-[#070b17]/70 py-14">
          <div className="mx-auto max-w-7xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-bold text-white sm:text-3xl">
              Built for Dedicated Cricket Tracking
            </h2>
            <p className="mx-auto mt-2 max-w-2xl text-center text-sm text-slate-400">
              Automatic fixture categorization, full Test/ODI/T20 scorecards, points tables, player career stats, and personalised game-day alerts.
            </p>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  icon: Radio,
                  title: "Automatic Live Score Sync",
                  desc: "Background cron & live polling fetch scores, overs, run rates, and required run rates directly from the Cricket API.",
                },
                {
                  icon: CalendarClock,
                  title: "Today, Tomorrow & Upcoming",
                  desc: "Matches auto-classify into Live, Upcoming, Completed, Postponed, or Cancelled in your timezone (Asia/Kolkata default).",
                },
                {
                  icon: Heart,
                  title: "Follow Favourite Teams",
                  desc: "Save your favourite national, Under-19, and franchise teams in PostgreSQL to prioritize their live matches.",
                },
                {
                  icon: Trophy,
                  title: "Tournaments & Points Tables",
                  desc: "Browse IPL, ICC World Cups, Under-19 series, Asia Cup, and bilateral series with standings and NRR.",
                },
                {
                  icon: UserRound,
                  title: "Player Career Statistics",
                  desc: "Search players and inspect batting averages, strike rates, 100s/50s, bowling wickets, and economy rates.",
                },
                {
                  icon: Bell,
                  title: "Game-Day Notifications",
                  desc: "Receive deduplicated alerts when followed teams play tomorrow, start soon, go live, or finish a match.",
                },
              ].map((feat) => {
                const Icon = feat.icon;
                return (
                  <div key={feat.title} className="glass-card rounded-2xl p-6">
                    <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400 border border-sky-500/25">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="text-base font-semibold text-white">{feat.title}</h3>
                    <p className="mt-1.5 text-sm text-slate-400">{feat.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-800/80 py-6 text-center text-xs text-slate-500">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            CricPulse Live — Dedicated Cricket Tracker
          </span>
          <span>Powered by Next.js, PostgreSQL &amp; Prisma</span>
        </div>
      </footer>
    </div>
  );
}
