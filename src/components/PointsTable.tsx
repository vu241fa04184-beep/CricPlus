import Link from "next/link";
import { TeamLogo } from "@/components/TeamLogo";

export interface StandingRow {
  id: string;
  teamId: string | null;
  teamName: string;
  teamShortName: string | null;
  teamLogo: string | null;
  matchesPlayed: number;
  wins: number;
  losses: number;
  ties: number;
  noResults: number;
  points: number;
  netRunRate: number | null;
  position: number | null;
}

export function PointsTable({ standings }: { standings: StandingRow[] }) {
  if (standings.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-sm text-slate-400">
        Points table data is not available for this tournament from the Cricket API.
      </div>
    );
  }

  return (
    <div className="glass-card overflow-hidden rounded-2xl">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-800 bg-slate-900/80 text-[11px] uppercase tracking-wider text-slate-400">
            <tr>
              <th className="px-4 py-3">#</th>
              <th className="px-4 py-3">Team</th>
              <th className="px-3 py-3 text-right">P</th>
              <th className="px-3 py-3 text-right">W</th>
              <th className="px-3 py-3 text-right">L</th>
              <th className="px-3 py-3 text-right">NR</th>
              <th className="px-3 py-3 text-right">NRR</th>
              <th className="px-4 py-3 text-right">PTS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
            {standings.map((row, idx) => (
              <tr key={row.id} className="hover:bg-slate-800/40 transition">
                <td className="px-4 py-3 text-xs text-slate-400">
                  {row.position ?? idx + 1}
                </td>
                <td className="px-4 py-3 font-sans">
                  <div className="flex items-center gap-2.5">
                    <TeamLogo
                      name={row.teamName}
                      shortName={row.teamShortName}
                      logo={row.teamLogo}
                      size="sm"
                    />
                    {row.teamId ? (
                      <Link
                        href={`/teams/${row.teamId}`}
                        className="font-semibold text-white hover:text-sky-400"
                      >
                        {row.teamName}
                      </Link>
                    ) : (
                      <span className="font-semibold text-white">{row.teamName}</span>
                    )}
                  </div>
                </td>
                <td className="px-3 py-3 text-right text-slate-300">{row.matchesPlayed}</td>
                <td className="px-3 py-3 text-right text-emerald-300">{row.wins}</td>
                <td className="px-3 py-3 text-right text-rose-300">{row.losses}</td>
                <td className="px-3 py-3 text-right text-slate-400">{row.noResults}</td>
                <td className="px-3 py-3 text-right text-slate-300">
                  {row.netRunRate !== null
                    ? `${row.netRunRate >= 0 ? "+" : ""}${row.netRunRate.toFixed(3)}`
                    : "—"}
                </td>
                <td className="px-4 py-3 text-right font-bold text-sky-300">
                  {row.points}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
