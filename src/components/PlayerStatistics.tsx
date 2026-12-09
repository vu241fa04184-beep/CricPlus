export interface PlayerStatRow {
  id: string;
  format: string;
  matches: number;
  innings: number;
  runs: number;
  highScore: string | null;
  average: number;
  strikeRate: number;
  centuries: number;
  halfCenturies: number;
  wickets: number;
  bowlingAverage: number;
  economy: number;
  bestBowling: string | null;
}

export function PlayerStatistics({ statistics }: { statistics: PlayerStatRow[] }) {
  if (statistics.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-sm text-slate-400">
        Detailed format-wise career statistics are not yet available from the Cricket API for this player.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Batting Statistics */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 bg-slate-900/70 px-5 py-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-sky-400">
            Batting Career Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Format</th>
                <th className="px-3 py-3 text-right">Mat</th>
                <th className="px-3 py-3 text-right">Inn</th>
                <th className="px-3 py-3 text-right">Runs</th>
                <th className="px-3 py-3 text-right">HS</th>
                <th className="px-3 py-3 text-right">Avg</th>
                <th className="px-3 py-3 text-right">SR</th>
                <th className="px-3 py-3 text-right">100s</th>
                <th className="px-4 py-3 text-right">50s</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
              {statistics.map((st) => (
                <tr key={`${st.id}-bat`} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-sans font-semibold text-white">
                    {st.format}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-300">{st.matches}</td>
                  <td className="px-3 py-3 text-right text-slate-300">{st.innings}</td>
                  <td className="px-3 py-3 text-right font-bold text-sky-300">{st.runs}</td>
                  <td className="px-3 py-3 text-right text-slate-300">{st.highScore || "—"}</td>
                  <td className="px-3 py-3 text-right text-slate-200">{st.average.toFixed(2)}</td>
                  <td className="px-3 py-3 text-right text-slate-200">{st.strikeRate.toFixed(2)}</td>
                  <td className="px-3 py-3 text-right text-emerald-300">{st.centuries}</td>
                  <td className="px-4 py-3 text-right text-emerald-300">{st.halfCenturies}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bowling Statistics */}
      <div className="glass-card overflow-hidden rounded-2xl">
        <div className="border-b border-slate-800 bg-slate-900/70 px-5 py-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-emerald-400">
            Bowling Career Summary
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
              <tr>
                <th className="px-4 py-3">Format</th>
                <th className="px-3 py-3 text-right">Mat</th>
                <th className="px-3 py-3 text-right">Wickets</th>
                <th className="px-3 py-3 text-right">Bowl Avg</th>
                <th className="px-3 py-3 text-right">Economy</th>
                <th className="px-4 py-3 text-right">Best</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 font-mono tabular-nums">
              {statistics.map((st) => (
                <tr key={`${st.id}-bowl`} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-sans font-semibold text-white">
                    {st.format}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-300">{st.matches}</td>
                  <td className="px-3 py-3 text-right font-bold text-emerald-300">
                    {st.wickets}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-200">
                    {st.bowlingAverage.toFixed(2)}
                  </td>
                  <td className="px-3 py-3 text-right text-slate-200">
                    {st.economy.toFixed(2)}
                  </td>
                  <td className="px-4 py-3 text-right text-slate-300">
                    {st.bestBowling || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
