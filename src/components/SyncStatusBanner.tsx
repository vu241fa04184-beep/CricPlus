"use client";

import { useState } from "react";
import { RefreshCw, CheckCircle2, AlertCircle, Clock } from "lucide-react";
import { useRouter } from "next/navigation";

export interface SyncStatusInfo {
  apiConfigured: boolean;
  providerLabel?: string;
  lastSyncedAt: string | null;
  lastRunStatus: string | null;
  lastRunError: string | null;
  creditsRemaining: number | null;
}

export function SyncStatusBanner({
  syncStatus,
  canManualSync,
}: {
  syncStatus: SyncStatusInfo;
  canManualSync: boolean;
}) {
  const [syncing, setSyncing] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();

  async function triggerSync() {
    setSyncing(true);
    setMessage(null);
    try {
      const res = await fetch("/api/cron/sync?mode=full", { method: "POST" });
      const data = (await res.json()) as {
        matchSync?: { ok: boolean; recordsSynced: number; error?: string };
        error?: string;
      };
      if (!res.ok) {
        setMessage(data.error || "Sync failed");
      } else if (data.matchSync?.ok) {
        setMessage(`Synced ${data.matchSync.recordsSynced} matches from Cricket API`);
        router.refresh();
      } else {
        setMessage(data.matchSync?.error || "Sync completed with warnings");
      }
    } catch {
      setMessage("Unable to reach sync endpoint");
    } finally {
      setSyncing(false);
    }
  }

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-500/20 bg-slate-900/70 px-4 py-3 text-xs">
      <div className="flex flex-wrap items-center gap-3">
        {!syncStatus.apiConfigured ? (
          <span className="inline-flex items-center gap-1.5 text-amber-300 font-medium">
            <AlertCircle className="h-4 w-4 text-amber-400" />
            Cricket API key not configured in <code className="rounded bg-slate-800 px-1.5 py-0.5">.env</code> (`RAPIDAPI_KEY` or `CRICAPI_KEY`). Add your key to enable automatic live scores &amp; fixtures.
          </span>
        ) : syncStatus.lastRunError ? (
          <span className="inline-flex items-center gap-1.5 text-rose-300 font-medium">
            <AlertCircle className="h-4 w-4 text-rose-400" />
            API Sync Notice: {syncStatus.lastRunError}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-emerald-300 font-medium">
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
            {syncStatus.providerLabel || "Cricket API"} Connected
          </span>
        )}

        <span className="inline-flex items-center gap-1.5 text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          Last Updated:{" "}
          <span className="font-mono text-slate-200">
            {syncStatus.lastSyncedAt
              ? new Date(syncStatus.lastSyncedAt).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  dateStyle: "medium",
                  timeStyle: "short",
                })
              : "Never synced yet"}
          </span>
        </span>

        {syncStatus.creditsRemaining !== null && (
          <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-slate-300 font-mono">
            API Credits: {syncStatus.creditsRemaining}
          </span>
        )}

        {message && <span className="text-sky-300 font-medium">{message}</span>}
      </div>

      {canManualSync && syncStatus.apiConfigured && (
        <button
          type="button"
          onClick={triggerSync}
          disabled={syncing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 font-semibold text-sky-300 transition hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
          <span>{syncing ? "Syncing..." : "Sync Now"}</span>
        </button>
      )}
    </div>
  );
}
