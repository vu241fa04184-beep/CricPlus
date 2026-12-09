import { Users } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { TeamsClient } from "@/components/TeamsClient";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";
import { getFavouriteTeamIds } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TeamsDirectoryPage() {
  const { user, unreadNotifications, syncStatus } = await getShellContext();
  const [teams, favIds] = await Promise.all([
    prisma.team.findMany({ orderBy: { name: "asc" }, take: 24 }),
    getFavouriteTeamIds(user?.id),
  ]);

  const favSet = new Set(favIds);

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <Users className="h-6 w-6 text-sky-400" />
          Cricket Team Directory
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Follow international and franchise cricket teams to customize your live feed and notifications
        </p>
      </div>

      <TeamsClient
        initialTeams={teams.map((t) => ({ ...t, isFavourite: favSet.has(t.id) }))}
        isAuthenticated={Boolean(user)}
      />
    </AppShell>
  );
}
