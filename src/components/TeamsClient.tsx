"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Search, Users } from "lucide-react";
import { TeamCard, type TeamCardData } from "@/components/TeamCard";
import { EmptyState } from "@/components/EmptyState";
import { LoadingSpinner } from "@/components/LoadingSpinner";
import { classifyCricketCategory, groupItemsByCategory } from "@/lib/cricket-category";

interface TeamItem extends TeamCardData {
  isFavourite: boolean;
}

export function TeamsClient({
  initialTeams,
  isAuthenticated,
}: {
  initialTeams: TeamItem[];
  isAuthenticated: boolean;
}) {
  const [teams, setTeams] = useState<TeamItem[]>(initialTeams);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ page: String(page) });
        if (query.trim()) params.set("q", query.trim());
        const res = await fetch(`/api/cricket/teams?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as {
            teams: TeamItem[];
            totalPages: number;
          };
          setTeams(data.teams);
          setTotalPages(data.totalPages);
        }
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [query, page]);

  return (
    <div>
      <div className="mb-6 max-w-md relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
          }}
          placeholder="Search cricket teams by name or country..."
          className="w-full rounded-xl border border-sky-500/20 bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
        />
      </div>

      {loading ? (
        <LoadingSpinner label="Loading cricket teams..." />
      ) : teams.length > 0 ? (
        <>
          <div className="space-y-8">
            {groupItemsByCategory(teams, (t) =>
              classifyCricketCategory({ teamNames: [t.name] })
            ).map((group) => (
              <div key={group.key} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                  <span
                    className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${group.badgeClass}`}
                  >
                    {group.label}
                  </span>
                  <span className="font-mono text-xs text-slate-400">
                    {group.items.length} {group.items.length === 1 ? "team" : "teams"}
                  </span>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {group.items.map((t) => (
                    <TeamCard
                      key={t.id}
                      team={t}
                      isFavourite={t.isFavourite}
                      isAuthenticated={isAuthenticated}
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>

          {totalPages > 1 && (
            <div className="mt-6 flex items-center justify-center gap-3">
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
        </>
      ) : (
        <EmptyState
          title="No cricket teams synced yet"
          description="Teams are automatically added when fixtures and tournaments sync from the Cricket API."
          icon={<Users className="h-6 w-6" />}
        />
      )}
    </div>
  );
}
