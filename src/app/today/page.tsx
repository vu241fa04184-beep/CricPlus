import { Calendar } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { CategorizedMatches } from "@/components/CategorizedMatches";
import { EmptyState } from "@/components/EmptyState";
import { getShellContext } from "@/lib/shell-data";
import { queryMatches } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TodayMatchesPage() {
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();
  const todayRes = await queryMatches({
    userId: user?.id,
    timeZone,
    bucket: "today",
    limit: 50,
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <Calendar className="h-6 w-6 text-sky-400" />
          Today&apos;s Cricket Matches
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Scheduled for <span className="font-mono text-sky-300">{todayRes.todayKey}</span> in{" "}
          <span className="font-mono text-slate-200">{timeZone}</span>
        </p>
      </div>

      {todayRes.items.length > 0 ? (
        <CategorizedMatches matches={todayRes.items} timeZone={timeZone} showCountdown />
      ) : (
        <EmptyState
          title="No matches scheduled for today"
          description={`No cricket fixtures are scheduled on ${todayRes.todayKey} (${timeZone}) according to the synced Cricket API schedule.`}
          actionLabel="View Tomorrow's Matches"
          actionHref="/tomorrow"
          icon={<Calendar className="h-6 w-6" />}
        />
      )}
    </AppShell>
  );
}
