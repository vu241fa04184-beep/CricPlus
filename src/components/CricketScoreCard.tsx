import Link from "next/link";
import { MatchStatus } from "@prisma/client";
import { MapPin, Award } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { MatchWithDetails } from "@/lib/queries";
import { DEFAULT_TIMEZONE, formatMatchDateTime } from "@/lib/timezone";

export function CricketScoreCard({
  match,
  timeZone = DEFAULT_TIMEZONE,
}: {
  match: MatchWithDetails;
  timeZone?: string;
}) {
  const statusStyles: Record<MatchStatus, string> = {
    LIVE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/35",
    UPCOMING: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    COMPLETED: "bg-slate-800 text-slate-300 border-slate-700",
    POSTPONED: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    CANCELLED: "bg-rose-500/15 text-rose-300 border-rose-500/30",
  };

  return (
    <Link
      href={`/matches/${match.id}`}
      className="glass-card glass-card-hover block rounded-2xl p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusStyles[match.status]}`}
        >
          {match.status === MatchStatus.LIVE && (
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          )}
          {match.status}
        </span>
        <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
          {match.format}
        </span>
      </div>

      {match.tournament && (
        <p className="mb-2.5 truncate text-xs text-slate-400">
          {match.tournament.name}
        </p>
      )}

      <div className="space-y-2.5">
        {[match.homeTeam, match.awayTeam].map((team) => {
          const teamScores = match.scores.filter(
            (s) =>
              s.teamId === team.id ||
              (s.inningLabel || "").toLowerCase().includes(team.name.toLowerCase())
          );
          return (
            <div key={team.id} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <TeamLogo
                  name={team.name}
                  shortName={team.shortName}
                  logo={team.logo}
                  size="sm"
                />
                <span className="truncate text-sm font-semibold text-white">
                  {team.name}
                </span>
              </div>
              <div className="font-mono tabular-nums text-sm font-bold text-slate-100 shrink-0">
                {teamScores.length > 0 ? (
                  teamScores.map((s) => (
                    <span key={s.id} className="ml-2">
                      {s.runs}/{s.wickets}{" "}
                      <span className="text-xs font-normal text-slate-400">
                        ({s.overs})
                      </span>
                    </span>
                  ))
                ) : (
                  <span className="text-xs font-normal text-slate-500">—</span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-3.5 border-t border-slate-800/80 pt-3 text-xs">
        <p
          className={`font-medium ${
            match.status === MatchStatus.LIVE
              ? "text-emerald-300"
              : match.status === MatchStatus.COMPLETED
              ? "text-sky-300"
              : "text-slate-300"
          }`}
        >
          {match.resultText || match.statusText || formatMatchDateTime(match.startTime, timeZone)}
        </p>
        {match.playerOfTheMatch && (
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-amber-300">
            <Award className="h-3.5 w-3.5" />
            POTM: {match.playerOfTheMatch}
          </p>
        )}
        {match.venue && (
          <p className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-400 truncate">
            <MapPin className="h-3 w-3 shrink-0" />
            <span className="truncate">{match.venue}</span>
          </p>
        )}
      </div>
    </Link>
  );
}
