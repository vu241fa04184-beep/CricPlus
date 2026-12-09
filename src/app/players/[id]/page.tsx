import Link from "next/link";
import { notFound } from "next/navigation";
import { Globe2, UserRound } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { SyncStatusBanner } from "@/components/SyncStatusBanner";
import { PlayerStatistics } from "@/components/PlayerStatistics";
import { getShellContext } from "@/lib/shell-data";
import { syncPlayerDetails } from "@/lib/cricket-api/sync-service";

export const dynamic = "force-dynamic";

export default async function PlayerDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { user, unreadNotifications, syncStatus } = await getShellContext();

  const player = await syncPlayerDetails(id);
  if (!player) notFound();

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <SyncStatusBanner syncStatus={syncStatus} canManualSync={Boolean(user)} />

      <section className="glass-card mb-8 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center gap-5">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-sky-500/30 bg-slate-900 flex items-center justify-center">
            {player.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={player.image}
                alt={player.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound className="h-10 w-10 text-sky-400" />
            )}
          </div>

          <div className="space-y-1.5">
            <h1 className="text-2xl font-bold text-white sm:text-3xl">
              {player.name}
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
              {player.country && (
                <span className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1">
                  <Globe2 className="h-3.5 w-3.5 text-sky-400" />
                  {player.country}
                </span>
              )}
              {player.role && (
                <span className="rounded bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-300">
                  {player.role}
                </span>
              )}
              {player.team && (
                <Link
                  href={`/teams/${player.team.id}`}
                  className="rounded bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-300 hover:bg-sky-500/25"
                >
                  Team Profile →
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-3 border-t border-slate-800 pt-5 text-xs sm:grid-cols-3">
          <div>
            <span className="text-slate-500">Batting Style</span>
            <p className="mt-0.5 font-medium text-white">
              {player.battingStyle || "Unavailable"}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Bowling Style</span>
            <p className="mt-0.5 font-medium text-white">
              {player.bowlingStyle || "Unavailable"}
            </p>
          </div>
          <div>
            <span className="text-slate-500">Date / Place of Birth</span>
            <p className="mt-0.5 font-medium text-white">
              {[player.dateOfBirth, player.placeOfBirth].filter(Boolean).join(" • ") ||
                "Unavailable"}
            </p>
          </div>
        </div>
      </section>

      <PlayerStatistics statistics={player.statistics} />
    </AppShell>
  );
}
