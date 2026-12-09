import Link from "next/link";
import { Globe2, ArrowRight } from "lucide-react";
import { TeamLogo } from "@/components/TeamLogo";
import { FavouriteTeamButton } from "@/components/FavouriteTeamButton";

export interface TeamCardData {
  id: string;
  name: string;
  shortName: string | null;
  country: string | null;
  logo: string | null;
  rankingT20?: number | null;
  rankingOdi?: number | null;
  rankingTest?: number | null;
}

export function TeamCard({
  team,
  isFavourite,
  isAuthenticated,
}: {
  team: TeamCardData;
  isFavourite: boolean;
  isAuthenticated: boolean;
}) {
  return (
    <div className="glass-card glass-card-hover flex flex-col justify-between rounded-2xl p-5">
      <Link href={`/teams/${team.id}`} className="flex items-start gap-3.5">
        <TeamLogo
          name={team.name}
          shortName={team.shortName}
          logo={team.logo}
          size="md"
        />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-white">
            {team.name}
          </h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            {team.shortName && (
              <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-sky-300">
                {team.shortName}
              </span>
            )}
            {team.country && (
              <span className="inline-flex items-center gap-1 truncate">
                <Globe2 className="h-3 w-3" />
                {team.country}
              </span>
            )}
          </div>
        </div>
      </Link>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
        <FavouriteTeamButton
          teamId={team.id}
          initialFollowing={isFavourite}
          isAuthenticated={isAuthenticated}
          compact
        />
        <Link
          href={`/teams/${team.id}`}
          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 hover:text-sky-300"
        >
          Profile <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
