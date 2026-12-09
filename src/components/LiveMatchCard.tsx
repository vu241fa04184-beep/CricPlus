import Link from "next/link";
import { MapPin, Radio, ArrowUpRight, Star } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { MatchWithDetails } from "@/lib/queries";

export function LiveMatchCard({
  match,
  isFavouriteMatch = false,
}: {
  match: MatchWithDetails;
  isFavouriteMatch?: boolean;
}) {
  const latestScore = match.scores[match.scores.length - 1];

  return (
    <Link
      href={`/matches/${match.id}`}
      className="glass-card glass-card-hover block rounded-2xl p-5 relative overflow-hidden"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-300 border border-emerald-500/35">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            LIVE
          </span>
          <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300 border border-sky-500/25">
            {match.format}
          </span>
          {isFavouriteMatch && (
            <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300 border border-amber-500/30">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              Following
            </span>
          )}
        </div>
        <span className="inline-flex items-center gap-1 text-xs font-medium text-sky-400">
          Scorecard <ArrowUpRight className="h-3.5 w-3.5" />
        </span>
      </div>

      {match.tournament && (
        <p className="mb-3 truncate text-xs font-medium text-slate-400">
          {match.tournament.name}
        </p>
      )}

      <div className="space-y-3">
        {[match.homeTeam, match.awayTeam].map((team) => {
          const teamScores = match.scores.filter((s) => s.teamId === team.id);
          const fallbackScore =
            teamScores.length === 0 && match.scores.length > 0
              ? match.scores.filter((s) =>
                  (s.inningLabel || "").toLowerCase().includes(team.name.toLowerCase())
                )
              : teamScores;
          const displayScores = fallbackScore;

          return (
            <div key={team.id} className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <TeamLogo
                  name={team.name}
                  shortName={team.shortName}
                  logo={team.logo}
                  size="sm"
                />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-white">
                    {team.name}
                  </p>
                  {team.shortName && (
                    <p className="text-[11px] text-slate-400">{team.shortName}</p>
                  )}
                </div>
              </div>

              <div className="text-right font-mono tabular-nums shrink-0">
                {displayScores.length > 0 ? (
                  displayScores.map((s) => (
                    <div key={s.id} className="text-sm font-bold text-white">
                      {s.runs}/{s.wickets}{" "}
                      <span className="text-xs font-normal text-slate-400">
                        ({s.overs} ov)
                      </span>
                    </div>
                  ))
                ) : (
                  <span className="text-xs text-slate-500">Yet to bat</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3 text-xs">
        <span className="font-medium text-emerald-300">
          {match.statusText || "Match in progress"}
        </span>
        <div className="flex items-center gap-3 font-mono text-slate-300">
          {latestScore && latestScore.runRate > 0 && (
            <span>CRR: {latestScore.runRate.toFixed(2)}</span>
          )}
          {match.requiredRunRate && (
            <span className="text-sky-300">RRR: {match.requiredRunRate.toFixed(2)}</span>
          )}
          {match.targetScore && (
            <span className="text-amber-300">Target: {match.targetScore}</span>
          )}
        </div>
      </div>

      {match.venue && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
          <MapPin className="h-3 w-3 shrink-0 text-slate-500" />
          <span className="truncate">{match.venue}</span>
        </div>
      )}

      {!latestScore && (
        <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
          <Radio className="h-3 w-3 text-emerald-400" />
          <span>Waiting for first ball telemetry</span>
        </div>
      )}
    </Link>
  );
}
