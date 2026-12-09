"use client";

import { useCallback, useEffect, useState } from "react";
import { Radio, RefreshCw } from "lucide-react";
import { CategorizedMatches } from "@/components/CategorizedMatches";
import { EmptyState } from "@/components/EmptyState";
import { ErrorMessage } from "@/components/ErrorMessage";
import { SyncStatusBanner, type SyncStatusInfo } from "@/components/SyncStatusBanner";
import type { MatchWithDetails } from "@/lib/queries";

const POLL_MS = Number(process.env.NEXT_PUBLIC_LIVE_POLL_MS || "120000");

export function LiveScoresClient({
  initialMatches,
  initialSyncStatus,
  favouriteTeamIds,
  canManualSync,
}: {
  initialMatches: MatchWithDetails[];
  initialSyncStatus: SyncStatusInfo;
  favouriteTeamIds: string[];
  canManualSync: boolean;
}) {
  const [matches, setMatches] = useState<MatchWithDetails[]>(initialMatches);
  const [syncStatus, setSyncStatus] = useState<SyncStatusInfo>(initialSyncStatus);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchLive = useCallback(async (force = false) => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetch(`/api/cricket/live${force ? "?refresh=1" : ""}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        setError("Unable to retrieve live cricket scores.");
        return;
      }
      const data = (await res.json()) as {
        matches: MatchWithDetails[];
        syncStatus: SyncStatusInfo;
      };
      setMatches(data.matches);
      setSyncStatus(data.syncStatus);
    } catch {
      setError("Network error refreshing live cricket scores.");
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!syncStatus.apiConfigured) return;
    const interval = setInterval(() => {
      void fetchLive(false);
    }, Math.max(30_000, POLL_MS));
    return () => clearInterval(interval);
  }, [fetchLive, syncStatus.apiConfigured]);

  return (
    <div>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={canManualSync} />

      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-300 border border-emerald-500/35">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              Live Feed
            </span>
            <h1 className="text-2xl font-bold text-white">Live Cricket Scores</h1>
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Horizontal match rows grouped by International, Under-19, T20 Leagues &amp; Domestic • Auto-refreshing every {Math.round(Math.max(30_000, POLL_MS) / 1000)}s
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchLive(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 rounded-xl border border-sky-500/30 bg-sky-500/15 px-4 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Refreshing..." : "Refresh Live Scores"}
        </button>
      </div>

      {error && (
        <div className="mb-6">
          <ErrorMessage message={error} onRetry={() => fetchLive(true)} />
        </div>
      )}

      {matches.length > 0 ? (
        <CategorizedMatches
          matches={matches}
          favouriteTeamIds={favouriteTeamIds}
          variant="live-row"
        />
      ) : (
        <EmptyState
          title="No Live Cricket Matches Right Now"
          description={
            syncStatus.apiConfigured
              ? "There are currently no ongoing cricket matches reported by the Cricket API. Check Today's or Tomorrow's Matches for upcoming start times."
              : "Add your Cricket API key in .env to receive real-time live cricket scores automatically."
          }
          actionLabel="View Today's Matches"
          actionHref="/today"
          icon={<Radio className="h-6 w-6" />}
        />
      )}
    </div>
  );
}
