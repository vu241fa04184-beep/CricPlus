import type { NormalizedScorecardInning } from "@/lib/cricket-api/types";

export function Scoreboard({
  innings,
}: {
  innings: NormalizedScorecardInning[];
}) {
  if (innings.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-6 text-center text-sm text-slate-400">
        Detailed ball-by-ball / player batting and bowling scorecard is not currently supplied by the Cricket API for this match.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {innings.map((inn, idx) => (
        <div key={`${inn.title}-${idx}`} className="glass-card overflow-hidden rounded-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900/80 px-5 py-3.5">
            <h3 className="text-base font-semibold text-white">{inn.title}</h3>
            {inn.extras && (
              <span className="text-xs font-mono text-slate-300">
                Extras: {inn.extras.total} (b {inn.extras.byes ?? 0}, lb{" "}
                {inn.extras.legByes ?? 0}, w {inn.extras.wides ?? 0}, nb{" "}
                {inn.extras.noBalls ?? 0})
              </span>
            )}
          </div>

          {/* Batting Table */}
          {inn.batting.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Batter</th>
                    <th className="px-3 py-2.5">Dismissal</th>
                    <th className="px-3 py-2.5 text-right">R</th>
                    <th className="px-3 py-2.5 text-right">B</th>
                    <th className="px-3 py-2.5 text-right">4s</th>
                    <th className="px-3 py-2.5 text-right">6s</th>
                    <th className="px-4 py-2.5 text-right">SR</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {inn.batting.map((b, bIdx) => (
                    <tr key={`${b.name}-${bIdx}`} className="hover:bg-slate-800/35">
                      <td className="px-4 py-2.5 font-medium text-white">{b.name}</td>
                      <td className="px-3 py-2.5 text-xs text-slate-400">{b.dismissal}</td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-sky-300">
                        {b.runs}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {b.balls}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {b.fours}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {b.sixes}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                        {b.strikeRate.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Bowling Table */}
          {inn.bowling.length > 0 && (
            <div className="border-t border-slate-800 overflow-x-auto">
              <div className="bg-slate-900/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Bowling Figures
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-800 text-[11px] uppercase text-slate-400">
                  <tr>
                    <th className="px-4 py-2.5">Bowler</th>
                    <th className="px-3 py-2.5 text-right">O</th>
                    <th className="px-3 py-2.5 text-right">M</th>
                    <th className="px-3 py-2.5 text-right">R</th>
                    <th className="px-3 py-2.5 text-right">W</th>
                    <th className="px-3 py-2.5 text-right">WD</th>
                    <th className="px-3 py-2.5 text-right">NB</th>
                    <th className="px-4 py-2.5 text-right">ECO</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {inn.bowling.map((bw, bwIdx) => (
                    <tr key={`${bw.name}-${bwIdx}`} className="hover:bg-slate-800/35">
                      <td className="px-4 py-2.5 font-medium text-white">{bw.name}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {bw.overs}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {bw.maidens}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-300">
                        {bw.runs}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono font-bold text-emerald-300">
                        {bw.wickets}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-400">
                        {bw.wides}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-400">
                        {bw.noBalls}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-slate-300">
                        {bw.economy.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {inn.fallOfWickets && inn.fallOfWickets.length > 0 && (
            <div className="border-t border-slate-800 bg-slate-900/40 px-5 py-3 text-xs text-slate-300">
              <span className="font-semibold text-sky-400">Fall of Wickets: </span>
              {inn.fallOfWickets.join(" • ")}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
