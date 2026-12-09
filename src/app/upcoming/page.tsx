import { CalendarDays } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { UpcomingFixturesClient } from "@/components/UpcomingFixturesClient";
import { getShellContext } from "@/lib/shell-data";
import { queryMatches } from "@/lib/queries";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function UpcomingMatchesPage() {
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();
  const [upcomingRes, tournaments, teams] = await Promise.all([
    queryMatches({ userId: user?.id, timeZone, bucket: "upcoming", limit: 15 }),
    prisma.tournament.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 50,
    }),
    prisma.team.findMany({
      select: { id: true, name: true },
      orderBy: { name: "asc" },
      take: 80,
    }),
  ]);

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <CalendarDays className="h-6 w-6 text-sky-400" />
          Upcoming Cricket Fixtures
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Filter international and domestic schedules by date, tournament, team, format, and match status
        </p>
      </div>

      <UpcomingFixturesClient
        initialMatches={upcomingRes.items}
        tournaments={tournaments}
        teams={teams}
        timeZone={timeZone}
      />
    </AppShell>
  );
}
