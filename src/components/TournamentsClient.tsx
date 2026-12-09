"use client";

import { useState } from "react";
import { RefreshCw, Search, Trophy } from "lucide-react";
import { TournamentCard, type TournamentCardData } from "@/components/TournamentCard";
import { EmptyState } from "@/components/EmptyState";

export function TournamentsClient({
  initialTournaments,
  apiConfigured,
}: {
  initialTournaments: TournamentCardData[];
  apiConfigured: boolean;
}) {
  const [tournaments, setTournaments] = useState(initialTournaments);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearchOrSync(refresh = false) {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (refresh) params.set("refresh", "1");

      const res = await fetch(`/api/cricket/tournaments?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { tournaments: TournamentCardData[] };
        setTournaments(data.tournaments);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleSearchOrSync(true);
          }}
          className="flex flex-1 max-w-md items-center gap-2"
        >
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search IPL, World Cup, Asia Cup, bilateral series..."
              className="w-full rounded-xl border border-sky-500/20 bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
          >
            Search
          </button>
        </form>

        {apiConfigured && (
          <button
            type="button"
            disabled={loading}
            onClick={() => handleSearchOrSync(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3.5 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Sync Series from API
          </button>
        )}
      </div>

      {tournaments.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {tournaments.map((t) => (
            <TournamentCard key={t.id} tournament={t} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No cricket tournaments synced yet"
          description={
            apiConfigured
              ? "Click 'Sync Series from API' or search for a tournament like IPL or World Cup."
              : "Configure CRICAPI_KEY in .env to fetch IPL, ICC World Cups, Asia Cup, and domestic series."
          }
          icon={<Trophy className="h-6 w-6" />}
        />
      )}
    </div>
  );
}
