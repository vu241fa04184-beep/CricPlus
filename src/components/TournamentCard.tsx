import Link from "next/link";
import { Trophy, Calendar, ArrowRight } from "lucide-react";

export interface TournamentCardData {
  id: string;
  name: string;
  season: string | null;
  format: string | null;
  startDate: Date | string | null;
  endDate: Date | string | null;
  totalMatches: number | null;
  _count?: {
    matches: number;
    standings: number;
  };
}

export function TournamentCard({ tournament }: { tournament: TournamentCardData }) {
  return (
    <Link
      href={`/tournaments/${tournament.id}`}
      className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5"
    >
      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300 border border-amber-500/25">
            <Trophy className="h-4 w-4" />
          </div>
          <div className="flex items-center gap-1.5">
            {tournament.season && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[11px] font-mono text-slate-300">
                {tournament.season}
              </span>
            )}
            {tournament.format && (
              <span className="rounded bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-300">
                {tournament.format}
              </span>
            )}
          </div>
        </div>

        <h3 className="text-base font-semibold text-white line-clamp-2">
          {tournament.name}
        </h3>

        {tournament.startDate && (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
            <Calendar className="h-3.5 w-3.5 text-slate-500" />
            <span>
              {new Date(tournament.startDate).toLocaleDateString("en-IN", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </span>
          </p>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs">
        <span className="text-slate-400">
          {tournament._count?.matches ?? tournament.totalMatches ?? 0} Matches
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-sky-400">
          View Series <ArrowRight className="h-3.5 w-3.5" />
        </span>
      </div>
    </Link>
  );
}
