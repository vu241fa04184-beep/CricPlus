import { UserRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { PlayersClient } from "@/components/PlayersClient";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function PlayersDirectoryPage() {
  const { user, unreadNotifications, syncStatus } = await getShellContext();
  const players = await prisma.player.findMany({
    include: { statistics: { take: 1 } },
    orderBy: { updatedAt: "desc" },
    take: 24,
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <UserRound className="h-6 w-6 text-emerald-400" />
          Cricket Player Directory &amp; Statistics
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Search players to load career batting averages, strike rates, 100s/50s, wickets, and economy rates from the API
        </p>
      </div>

      <PlayersClient
        initialPlayers={players}
        apiConfigured={syncStatus.apiConfigured}
      />
    </AppShell>
  );
}
