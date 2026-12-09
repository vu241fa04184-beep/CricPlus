import { AppShell } from "@/components/AppShell";
import { LiveScoresClient } from "@/components/LiveScoresClient";
import { getShellContext } from "@/lib/shell-data";
import { getFavouriteTeamIds, queryMatches } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function LiveScoresPage() {
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();
  const [liveRes, favIds] = await Promise.all([
    queryMatches({ userId: user?.id, timeZone, bucket: "live", limit: 50 }),
    getFavouriteTeamIds(user?.id),
  ]);

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <LiveScoresClient
        initialMatches={liveRes.items}
        initialSyncStatus={syncStatus}
        favouriteTeamIds={favIds}
        canManualSync={Boolean(user)}
      />
    </AppShell>
  );
}
