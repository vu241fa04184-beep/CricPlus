import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SettingsForm } from "@/components/SettingsForm";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const { user, unreadNotifications, syncStatus } = await getShellContext();
  if (!user) redirect("/login");

  const recentLogs = await prisma.syncLog.findMany({
    orderBy: { completedAt: "desc" },
    take: 8,
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync />

      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <Settings className="h-6 w-6 text-sky-400" />
          Application Settings &amp; Sync Logs
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Configure your timezone, notification preferences, and inspect automated Cricket API sync history
        </p>
      </div>

      <div className="space-y-8">
        <SettingsForm
          initialSettings={{
            timezone: user.timezone,
            notificationsEnabled: user.notificationsEnabled,
            notifyTomorrow: user.notifyTomorrow,
            notifyLive: user.notifyLive,
            notifyResult: user.notifyResult,
            pushEnabled: user.pushEnabled,
          }}
        />

        <section className="glass-card overflow-hidden rounded-3xl">
          <div className="border-b border-slate-800 bg-slate-900/70 px-6 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-sky-400">
              Recent Background API Sync Logs
            </h2>
          </div>
          {recentLogs.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-slate-400 uppercase">
                  <tr>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Records</th>
                    <th className="px-4 py-3 text-right">Credits Left</th>
                    <th className="px-5 py-3">Completed At</th>
                    <th className="px-5 py-3">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono">
                  {recentLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-800/40">
                      <td className="px-5 py-3 text-white">{log.syncType}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold ${
                            log.status === "SUCCESS"
                              ? "bg-emerald-500/15 text-emerald-300"
                              : log.status === "SKIPPED"
                              ? "bg-amber-500/15 text-amber-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          {log.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-sky-300">
                        {log.recordsSynced}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-300">
                        {log.apiCreditsRemaining ?? "—"}
                      </td>
                      <td className="px-5 py-3 text-slate-300">
                        {new Date(log.completedAt).toLocaleString("en-IN", {
                          timeZone: user.timezone,
                        })}
                      </td>
                      <td className="px-5 py-3 font-sans text-slate-400 max-w-xs truncate">
                        {log.errorMessage || "OK"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-6 text-sm text-slate-400">
              No sync runs recorded yet. Configure <code className="text-sky-300">CRICAPI_KEY</code> in <code className="text-sky-300">.env</code> and trigger a sync.
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
