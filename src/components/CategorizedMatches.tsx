import { LiveMatchCard } from "@/components/LiveMatchCard";
import { MatchScheduleCard } from "@/components/MatchScheduleCard";
import { CricketScoreCard } from "@/components/CricketScoreCard";
import { groupItemsByCategory } from "@/lib/cricket-category";
import type { MatchWithDetails } from "@/lib/queries";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export function LiveMatchesRow({
  matches,
  favouriteTeamIds = [],
}: {
  matches: MatchWithDetails[];
  favouriteTeamIds?: string[];
}) {
  const favSet = new Set(favouriteTeamIds);
  if (matches.length === 0) return null;

  return (
    <div className="flex flex-row gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
      {matches.map((match) => (
        <div
          key={match.id}
          className="w-[320px] sm:w-[360px] shrink-0 snap-start"
        >
          <LiveMatchCard
            match={match}
            isFavouriteMatch={
              favSet.has(match.homeTeamId) || favSet.has(match.awayTeamId)
            }
          />
        </div>
      ))}
    </div>
  );
}

export function CategorizedMatches({
  matches,
  timeZone = DEFAULT_TIMEZONE,
  favouriteTeamIds = [],
  variant = "schedule",
  showCountdown = false,
}: {
  matches: MatchWithDetails[];
  timeZone?: string;
  favouriteTeamIds?: string[];
  variant?: "live-row" | "schedule" | "scorecard-row";
  showCountdown?: boolean;
}) {
  const groups = groupItemsByCategory(matches, (m) =>
    // Imported lazily-free inline classification
    classifyMatch(m)
  );

  if (groups.length === 0) return null;

  return (
    <div className="space-y-8">
      {groups.map((group) => (
        <div key={group.key} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-2.5">
              <span
                className={`rounded-lg border px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider ${group.badgeClass}`}
              >
                {group.label}
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">
                {group.subtitle}
              </span>
            </div>
            <span className="font-mono text-xs text-slate-400">
              {group.items.length} {group.items.length === 1 ? "match" : "matches"}
            </span>
          </div>

          {variant === "live-row" ? (
            <LiveMatchesRow
              matches={group.items}
              favouriteTeamIds={favouriteTeamIds}
            />
          ) : variant === "scorecard-row" ? (
            <div className="flex flex-row gap-4 overflow-x-auto pb-3 snap-x snap-mandatory">
              {group.items.map((m) => (
                <div
                  key={m.id}
                  className="w-[320px] sm:w-[360px] shrink-0 snap-start"
                >
                  <CricketScoreCard match={m} timeZone={timeZone} />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {group.items.map((m) => (
                <MatchScheduleCard
                  key={m.id}
                  match={m}
                  timeZone={timeZone}
                  showCountdown={showCountdown}
                />
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

import { classifyCricketCategory } from "@/lib/cricket-category";

function classifyMatch(m: MatchWithDetails) {
  return classifyCricketCategory({
    name: m.name,
    tournamentName: m.tournament?.name,
    teamNames: [m.homeTeam.name, m.awayTeam.name],
  });
}
