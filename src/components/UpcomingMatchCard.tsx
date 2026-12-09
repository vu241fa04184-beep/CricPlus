import Link from "next/link";
import { CalendarClock, MapPin, Timer } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { MatchWithDetails } from "@/lib/queries";
import {
  DEFAULT_TIMEZONE,
  formatMatchDateTime,
  formatRelativeCountdown,
} from "@/lib/timezone";

export function UpcomingMatchCard({
  match,
  timeZone = DEFAULT_TIMEZONE,
}: {
  match: MatchWithDetails;
  timeZone?: string;
}) {
  return (
    <Link
      href={`/matches/${match.id}`}
      className="glass-card glass-card-hover block rounded-2xl p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="rounded-md bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-300 border border-sky-500/25">
          {match.format}
        </span>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800/90 px-2.5 py-0.5 text-[11px] font-mono text-emerald-300 border border-emerald-500/20">
          <Timer className="h-3 w-3" />
          {formatRelativeCountdown(match.startTime)}
        </span>
      </div>

      {match.tournament && (
        <p className="mb-3 truncate text-xs font-medium text-slate-400">
          {match.tournament.name}
        </p>
      )}

      <div className="flex items-center justify-between gap-3 py-2">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <TeamLogo
            name={match.homeTeam.name}
            shortName={match.homeTeam.shortName}
            logo={match.homeTeam.logo}
            size="sm"
          />
          <span className="truncate text-sm font-semibold text-white">
            {match.homeTeam.shortName || match.homeTeam.name}
          </span>
        </div>

        <span className="text-xs font-bold uppercase tracking-widest text-slate-500">
          VS
        </span>

        <div className="flex items-center justify-end gap-2.5 min-w-0 flex-1">
          <span className="truncate text-sm font-semibold text-white text-right">
            {match.awayTeam.shortName || match.awayTeam.name}
          </span>
          <TeamLogo
            name={match.awayTeam.name}
            shortName={match.awayTeam.shortName}
            logo={match.awayTeam.logo}
            size="sm"
          />
        </div>
      </div>

      <div className="mt-3 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-1.5 text-slate-300">
          <CalendarClock className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span>{formatMatchDateTime(match.startTime, timeZone)}</span>
        </div>
        {match.venue && (
          <div className="flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 text-slate-500 shrink-0" />
            <span className="truncate">{match.venue}</span>
          </div>
        )}
      </div>
    </Link>
  );
}
