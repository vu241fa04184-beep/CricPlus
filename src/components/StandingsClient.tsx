"use client";

import { useMemo, useState } from "react";
import { FilterDropdown } from "@/components/FilterDropdown";
import { PointsTable, type StandingRow } from "@/components/PointsTable";

export interface TournamentWithStandings {
  id: string;
  name: string;
  season: string | null;
  standings: StandingRow[];
}

export function StandingsClient({
  tournaments,
}: {
  tournaments: TournamentWithStandings[];
}) {
  const seasons = useMemo(() => {
    const set = new Set<string>();
    tournaments.forEach((t) => {
      if (t.season) set.add(t.season);
    });
    return Array.from(set).sort().reverse();
  }, [tournaments]);

  const [season, setSeason] = useState("");
  const filteredTournaments = useMemo(
    () =>
      season ? tournaments.filter((t) => t.season === season) : tournaments,
    [tournaments, season]
  );

  const [selectedId, setSelectedId] = useState(
    filteredTournaments[0]?.id || ""
  );

  const activeTournament =
    filteredTournaments.find((t) => t.id === selectedId) ||
    filteredTournaments[0];

  return (
    <div className="space-y-6">
      <div className="grid gap-3 rounded-2xl border border-sky-500/20 bg-slate-900/70 p-4 sm:grid-cols-2">
        <FilterDropdown
          label="Season"
          value={season}
          onChange={(v) => {
            setSeason(v);
            setSelectedId("");
          }}
          options={[
            { value: "", label: "All Seasons" },
            ...seasons.map((s) => ({ value: s, label: s })),
          ]}
        />
        <FilterDropdown
          label="Tournament"
          value={activeTournament?.id || ""}
          onChange={setSelectedId}
          options={
            filteredTournaments.length > 0
              ? filteredTournaments.map((t) => ({ value: t.id, label: t.name }))
              : [{ value: "", label: "No tournaments synced" }]
          }
        />
      </div>

      {activeTournament ? (
        <div>
          <h2 className="mb-3 text-lg font-bold text-white">
            {activeTournament.name} — Points Table
          </h2>
          <PointsTable standings={activeTournament.standings} />
        </div>
      ) : (
        <PointsTable standings={[]} />
      )}
    </div>
  );
}
