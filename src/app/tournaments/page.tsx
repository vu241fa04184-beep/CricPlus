import { Trophy } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { TournamentsClient } from "@/components/TournamentsClient";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function TournamentsPage() {
  const { user, unreadNotifications, syncStatus } = await getShellContext();
  const tournaments = await prisma.tournament.findMany({
    include: { _count: { select: { matches: true, standings: true } } },
    orderBy: [{ startDate: "desc" }, { updatedAt: "desc" }],
    take: 40,
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <Trophy className="h-6 w-6 text-amber-400" />
          Cricket Tournaments &amp; Series
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Explore IPL, ICC World Cups, Asia Cup, bilateral series, and domestic cricket leagues
        </p>
      </div>
      <TournamentsClient
        initialTournaments={tournaments}
        apiConfigured={syncStatus.apiConfigured}
      />
    </AppShell>
  );
}
