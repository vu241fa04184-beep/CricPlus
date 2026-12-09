"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Search, Trophy, Users, UserRound, Calendar, Loader2 } from "lucide-react";

interface SearchResults {
  teams: Array<{ id: string; name: string; shortName: string | null; country: string | null }>;
  players: Array<{ id: string; name: string; country: string | null; role: string | null }>;
  tournaments: Array<{ id: string; name: string; season: string | null }>;
  matches: Array<{ id: string; name: string | null; status: string; format: string }>;
}

export function SearchBar({ placeholder = "Search teams, players, tournaments, matches..." }: { placeholder?: string }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(trimmed)}`);
        if (res.ok) {
          const data = (await res.json()) as SearchResults;
          setResults(data);
          setOpen(true);
        }
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => clearTimeout(timer);
  }, [query]);

  const hasResults =
    results &&
    (results.teams.length > 0 ||
      results.players.length > 0 ||
      results.tournaments.length > 0 ||
      results.matches.length > 0);

  return (
    <div ref={containerRef} className="relative w-full max-w-md">
      <div className="relative flex items-center">
        <Search className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400" />
        <input
          type="search"
          value={query}
          onFocus={() => results && setOpen(true)}
          onChange={(e) => {
            const val = e.target.value;
            setQuery(val);
            if (val.trim().length < 2) {
              setResults(null);
              setOpen(false);
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-xl border border-sky-500/20 bg-slate-900/80 py-2 pl-10 pr-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none focus:ring-1 focus:ring-sky-400/50"
        />
        {loading && (
          <Loader2 className="absolute right-3 h-4 w-4 animate-spin text-sky-400" />
        )}
      </div>

      {open && query.trim().length >= 2 && results && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-sky-500/25 bg-[#090f1e] p-2 shadow-2xl">
          {!hasResults ? (
            <div className="p-4 text-center text-xs text-slate-400">
              No cricket records matched &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-2">
              {results.matches.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Matches
                  </div>
                  {results.matches.slice(0, 4).map((m) => (
                    <Link
                      key={m.id}
                      href={`/matches/${m.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-slate-200 hover:bg-slate-800/80"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{m.name || "Cricket Match"}</span>
                      </span>
                      <span className="ml-2 shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                        {m.status}
                      </span>
                    </Link>
                  ))}
                </div>
              )}

              {results.teams.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Teams
                  </div>
                  {results.teams.slice(0, 4).map((t) => (
                    <Link
                      key={t.id}
                      href={`/teams/${t.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-200 hover:bg-slate-800/80"
                    >
                      <Users className="h-3.5 w-3.5 shrink-0 text-sky-400" />
                      <span className="truncate">{t.name}</span>
                      {t.shortName && (
                        <span className="text-xs text-slate-400">({t.shortName})</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}

              {results.players.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Players
                  </div>
                  {results.players.slice(0, 4).map((p) => (
                    <Link
                      key={p.id}
                      href={`/players/${p.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-sm text-slate-200 hover:bg-slate-800/80"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <UserRound className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                        <span className="truncate">{p.name}</span>
                      </span>
                      {p.country && (
                        <span className="text-xs text-slate-400">{p.country}</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}

              {results.tournaments.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                    Tournaments
                  </div>
                  {results.tournaments.slice(0, 4).map((tr) => (
                    <Link
                      key={tr.id}
                      href={`/tournaments/${tr.id}`}
                      onClick={() => setOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-200 hover:bg-slate-800/80"
                    >
                      <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                      <span className="truncate">{tr.name}</span>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
