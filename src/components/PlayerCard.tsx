import Link from "next/link";
import { UserRound, Globe2, ArrowUpRight } from "lucide-react";

export interface PlayerCardData {
  id: string;
  name: string;
  country: string | null;
  role: string | null;
  image: string | null;
  statistics?: Array<{
    format: string;
    matches: number;
    runs: number;
    wickets: number;
    average: number;
  }>;
}

export function PlayerCard({ player }: { player: PlayerCardData }) {
  const topStat = player.statistics?.[0];

  return (
    <Link
      href={`/players/${player.id}`}
      className="glass-card glass-card-hover block rounded-2xl p-5"
    >
      <div className="flex items-center gap-3.5">
        <div className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-sky-500/25 bg-slate-900 flex items-center justify-center">
          {player.image ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={player.image}
              alt={player.name}
              className="h-full w-full object-cover"
            />
          ) : (
            <UserRound className="h-6 w-6 text-sky-400" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-white">
            {player.name}
          </h3>
          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            {player.country && (
              <span className="inline-flex items-center gap-1">
                <Globe2 className="h-3 w-3 text-sky-400" />
                {player.country}
              </span>
            )}
            {player.role && (
              <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[11px] font-medium text-emerald-300">
                {player.role}
              </span>
            )}
          </div>
        </div>
        <ArrowUpRight className="h-4 w-4 text-sky-400 shrink-0" />
      </div>

      {topStat && (
        <div className="mt-4 grid grid-cols-3 gap-2 border-t border-slate-800/80 pt-3 text-center font-mono text-xs">
          <div>
            <div className="text-[10px] uppercase text-slate-500">Mat</div>
            <div className="font-semibold text-white">{topStat.matches}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500">Runs</div>
            <div className="font-semibold text-sky-300">{topStat.runs}</div>
          </div>
          <div>
            <div className="text-[10px] uppercase text-slate-500">Wkts</div>
            <div className="font-semibold text-emerald-300">{topStat.wickets}</div>
          </div>
        </div>
      )}
    </Link>
  );
}
