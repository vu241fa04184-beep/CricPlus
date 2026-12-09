import { CalendarClock } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { CategorizedMatches } from "@/components/CategorizedMatches";
import { EmptyState } from "@/components/EmptyState";
import { getShellContext } from "@/lib/shell-data";
import { queryMatches } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function TomorrowMatchesPage() {
  const { user, timeZone, unreadNotifications, syncStatus } = await getShellContext();
  const tomorrowRes = await queryMatches({
    userId: user?.id,
    timeZone,
    bucket: "tomorrow",
    limit: 50,
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <CalendarClock className="h-6 w-6 text-emerald-400" />
          Tomorrow&apos;s Cricket Matches
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Fixtures for <span className="font-mono text-emerald-300">{tomorrowRes.tomorrowKey}</span> in{" "}
          <span className="font-mono text-slate-200">{timeZone}</span> with live start countdowns
        </p>
      </div>

      {tomorrowRes.items.length > 0 ? (
        <CategorizedMatches
          matches={tomorrowRes.items}
          timeZone={timeZone}
          showCountdown
        />
      ) : (
        <EmptyState
          title="No matches scheduled for tomorrow"
          description={`No cricket fixtures are scheduled on ${tomorrowRes.tomorrowKey} (${timeZone}). Check Upcoming Fixtures for later dates.`}
          actionLabel="Browse Upcoming Fixtures"
          actionHref="/upcoming"
          icon={<CalendarClock className="h-6 w-6" />}
        />
      )}
    </AppShell>
  );
}
