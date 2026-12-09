"use client";

import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { FilterDropdown } from "@/components/FilterDropdown";
import { CategorizedMatches } from "@/components/CategorizedMatches";
import { EmptyState } from "@/components/EmptyState";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import type { MatchWithDetails } from "@/lib/queries";

export function UpcomingFixturesClient({
  initialMatches,
  tournaments,
  teams,
  timeZone,
}: {
  initialMatches: MatchWithDetails[];
  tournaments: Array<{ id: string; name: string }>;
  teams: Array<{ id: string; name: string }>;
  timeZone: string;
}) {
  const [matches, setMatches] = useState<MatchWithDetails[]>(initialMatches);
  const [format, setFormat] = useState("");
  const [status, setStatus] = useState("UPCOMING");
  const [tournamentId, setTournamentId] = useState("");
  const [teamId, setTeamId] = useState("");
  const [dateKey, setDateKey] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      setLoading(true);
      try {
        const params = new URLSearchParams({
          tz: timeZone,
          page: String(page),
          limit: "15",
        });
        if (format) params.set("format", format);
        if (status) params.set("status", status);
        if (tournamentId) params.set("tournamentId", tournamentId);
        if (teamId) params.set("teamId", teamId);
        if (dateKey) params.set("date", dateKey);

        const res = await fetch(`/api/cricket/matches?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as {
            items: MatchWithDetails[];
            totalPages: number;
          };
          setMatches(data.items);
          setTotalPages(data.totalPages);
        }
      } finally {
        setLoading(false);
      }
    }
    void load();
    return () => controller.abort();
  }, [format, status, tournamentId, teamId, dateKey, page, timeZone]);

  return (
    <div>
      <div className="mb-6 grid gap-3 rounded-2xl border border-sky-500/20 bg-slate-900/70 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <FilterDropdown
          label="Status"
          value={status}
          onChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
          options={[
            { value: "UPCOMING", label: "Upcoming" },
            { value: "LIVE", label: "Live" },
            { value: "COMPLETED", label: "Completed" },
            { value: "POSTPONED", label: "Postponed" },
            { value: "CANCELLED", label: "Cancelled" },
            { value: "", label: "All Statuses" },
          ]}
        />
        <FilterDropdown
          label="Format"
          value={format}
          onChange={(v) => {
            setFormat(v);
            setPage(1);
          }}
          options={[
            { value: "", label: "All Formats" },
            { value: "T20", label: "T20" },
            { value: "ODI", label: "ODI" },
            { value: "TEST", label: "Test" },
          ]}
        />
        <FilterDropdown
          label="Tournament"
          value={tournamentId}
          onChange={(v) => {
            setTournamentId(v);
            setPage(1);
          }}
          options={[
            { value: "", label: "All Tournaments" },
            ...tournaments.map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
        <FilterDropdown
          label="Team"
          value={teamId}
          onChange={(v) => {
            setTeamId(v);
            setPage(1);
          }}
          options={[
            { value: "", label: "All Teams" },
            ...teams.map((t) => ({ value: t.id, label: t.name })),
          ]}
        />
        <label className="flex flex-col gap-1 text-xs text-slate-400">
          <span className="font-medium">Date ({timeZone})</span>
          <input
            type="date"
            value={dateKey}
            onChange={(e) => {
              setDateKey(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-sky-500/20 bg-slate-900/90 px-3 py-2 text-sm text-slate-100 focus:border-sky-400 focus:outline-none"
          />
        </label>
      </div>

      {loading ? (
        <LoadingSpinner label="Filtering cricket schedule..." />
      ) : matches.length > 0 ? (
        <div className="space-y-3">
          <CategorizedMatches
            matches={matches}
            timeZone={timeZone}
            showCountdown
          />

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" /> Prev
              </button>
              <span className="text-xs font-mono text-slate-400">
                Page {page} of {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 disabled:opacity-40 cursor-pointer"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <EmptyState
          title="No matches match your filters"
          description="Try clearing the date, format, or tournament filter to view more cricket fixtures."
          icon={<CalendarDays className="h-6 w-6" />}
        />
      )}
    </div>
  );
}
