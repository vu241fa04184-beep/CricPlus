import { BarChart3 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { StandingsClient } from "@/components/StandingsClient";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function StandingsPage() {
  const { user, unreadNotifications, syncStatus } = await getShellContext();

  const tournaments = await prisma.tournament.findMany({
    include: {
      standings: {
        orderBy: [{ points: "desc" }, { netRunRate: "desc" }],
      },
    },
    orderBy: [{ startDate: "desc" }, { updatedAt: "desc" }],
    take: 30,
  });

  // Sort tournaments with standings first
  const sorted = [...tournaments].sort(
    (a, b) => b.standings.length - a.standings.length
  );

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <BarChart3 className="h-6 w-6 text-sky-400" />
          Cricket Rankings &amp; Points Tables
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Inspect tournament standings, wins, losses, no results, points, and Net Run Rate (NRR)
        </p>
      </div>

      <StandingsClient tournaments={sorted} />
    </AppShell>
  );
}
