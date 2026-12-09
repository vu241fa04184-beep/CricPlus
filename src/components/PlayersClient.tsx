"use client";

import { useState } from "react";
import { Search, UserRound, Loader2 } from "lucide-react";
import { PlayerCard, type PlayerCardData } from "@/components/PlayerCard";
import { EmptyState } from "@/components/EmptyState";

export function PlayersClient({
  initialPlayers,
  apiConfigured,
}: {
  initialPlayers: PlayerCardData[];
  apiConfigured: boolean;
}) {
  const [players, setPlayers] = useState<PlayerCardData[]>(initialPlayers);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      const res = await fetch(`/api/cricket/players?${params.toString()}`);
      if (res.ok) {
        const data = (await res.json()) as { players: PlayerCardData[] };
        setPlayers(data.players);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <form onSubmit={handleSearch} className="mb-6 flex max-w-lg items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search cricketers (e.g. Virat Kohli, Jasprit Bumrah, Pat Cummins)..."
            className="w-full rounded-xl border border-sky-500/20 bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-sky-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-sky-400 cursor-pointer"
        >
          {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Search
        </button>
      </form>

      {players.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {players.map((p) => (
            <PlayerCard key={p.id} player={p} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="Search Cricket Players"
          description={
            apiConfigured
              ? "Enter a player's name above to search CricketData.org and view verified batting & bowling career stats."
              : "Configure CRICAPI_KEY in .env to search international and franchise players from CricketData.org."
          }
          icon={<UserRound className="h-6 w-6" />}
        />
      )}
    </div>
  );
}
