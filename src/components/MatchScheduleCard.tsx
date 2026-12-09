import Link from "next/link";
import { MatchStatus } from "@prisma/client";
import { Calendar, Clock, MapPin, Timer } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import type { MatchWithDetails } from "@/lib/queries";
import {
  DEFAULT_TIMEZONE,
  formatMatchDateTime,
  formatMatchTimeOnly,
  formatRelativeCountdown,
} from "@/lib/timezone";

export function MatchScheduleCard({
  match,
  timeZone = DEFAULT_TIMEZONE,
  showCountdown = false,
}: {
  match: MatchWithDetails;
  timeZone?: string;
  showCountdown?: boolean;
}) {
  return (
    <Link
      href={`/matches/${match.id}`}
      className="glass-card glass-card-hover flex flex-col gap-4 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
              match.status === MatchStatus.LIVE
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/35"
                : match.status === MatchStatus.COMPLETED
                ? "bg-slate-800 text-slate-300"
                : "bg-sky-500/15 text-sky-300 border border-sky-500/30"
            }`}
          >
            {match.status}
          </span>
          <span className="rounded bg-slate-800 px-2 py-0.5 font-semibold text-slate-200">
            {match.format}
          </span>
          {match.tournament && (
            <span className="truncate text-slate-400">{match.tournament.name}</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <TeamLogo
              name={match.homeTeam.name}
              shortName={match.homeTeam.shortName}
              logo={match.homeTeam.logo}
              size="sm"
            />
            <span className="font-semibold text-white">{match.homeTeam.name}</span>
          </div>
          <span className="text-xs font-bold text-slate-500">vs</span>
          <div className="flex items-center gap-2">
            <TeamLogo
              name={match.awayTeam.name}
              shortName={match.awayTeam.shortName}
              logo={match.awayTeam.logo}
              size="sm"
            />
            <span className="font-semibold text-white">{match.awayTeam.name}</span>
          </div>
        </div>

        {match.venue && (
          <p className="flex items-center gap-1.5 text-xs text-slate-400">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span className="truncate">{match.venue}</span>
          </p>
        )}
      </div>

      <div className="flex flex-row items-center justify-between gap-3 border-t border-slate-800/80 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0 shrink-0">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-200">
          <Calendar className="h-3.5 w-3.5 text-sky-400" />
          <span>{formatMatchDateTime(match.startTime, timeZone)}</span>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-400">
          <Clock className="h-3.5 w-3.5" />
          <span>{formatMatchTimeOnly(match.startTime, timeZone)}</span>
          {showCountdown && match.status === MatchStatus.UPCOMING && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-mono text-emerald-300 border border-emerald-500/25">
              <Timer className="h-3 w-3" />
              {formatRelativeCountdown(match.startTime)}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}
