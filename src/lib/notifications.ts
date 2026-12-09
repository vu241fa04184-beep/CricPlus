import { MatchStatus, NotificationType } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { DEFAULT_TIMEZONE, formatMatchTimeOnly, getTodayTomorrowKeys } from "@/lib/timezone";

interface MatchForNotification {
  id: string;
  name: string | null;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  awayTeamName: string;
  startTime: Date;
  status: MatchStatus;
  previousStatus?: MatchStatus | null;
  statusText: string | null;
  resultText: string | null;
  currentInnings: number | null;
  previousInnings?: number | null;
}

async function createNotificationSafe(params: {
  userId: string;
  matchId: string;
  dedupeKey: string;
  type: NotificationType;
  title: string;
  message: string;
}) {
  try {
    await prisma.notification.upsert({
      where: {
        userId_dedupeKey: {
          userId: params.userId,
          dedupeKey: params.dedupeKey,
        },
      },
      update: {},
      create: {
        userId: params.userId,
        matchId: params.matchId,
        dedupeKey: params.dedupeKey,
        type: params.type,
        title: params.title,
        message: params.message,
      },
    });
  } catch {
    // Ignore duplicate race conditions gracefully
  }
}

export async function generateNotificationsForMatch(match: MatchForNotification) {
  const followers = await prisma.favouriteTeam.findMany({
    where: {
      teamId: { in: [match.homeTeamId, match.awayTeamId] },
      user: { notificationsEnabled: true },
    },
    include: {
      user: {
        select: {
          id: true,
          timezone: true,
          notificationsEnabled: true,
          notifyTomorrow: true,
          notifyLive: true,
          notifyResult: true,
        },
      },
      team: { select: { id: true, name: true } },
    },
  });

  if (followers.length === 0) return;

  const seenUserIds = new Set<string>();
  const now = Date.now();
  const minutesToStart = (match.startTime.getTime() - now) / 60_000;
  const matchTitle = match.name || `${match.homeTeamName} vs ${match.awayTeamName}`;

  for (const fav of followers) {
    if (seenUserIds.has(fav.user.id)) continue;
    seenUserIds.add(fav.user.id);

    const tz = fav.user.timezone || DEFAULT_TIMEZONE;
    const { tomorrowKey } = getTodayTomorrowKeys(tz);
    const matchDateKey = new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(match.startTime);

    // 1. Tomorrow's fixture alert
    if (
      fav.user.notifyTomorrow &&
      match.status === MatchStatus.UPCOMING &&
      matchDateKey === tomorrowKey
    ) {
      await createNotificationSafe({
        userId: fav.user.id,
        matchId: match.id,
        dedupeKey: `TOMORROW:${match.id}:${tomorrowKey}`,
        type: NotificationType.TOMORROW_FIXTURE,
        title: `Tomorrow: ${fav.team.name} in action`,
        message: `${matchTitle} starts tomorrow at ${formatMatchTimeOnly(
          match.startTime,
          tz
        )} (${tz}).`,
      });
    }

    // 2. Match starting soon (within 60 minutes)
    if (
      fav.user.notifyLive &&
      match.status === MatchStatus.UPCOMING &&
      minutesToStart > 0 &&
      minutesToStart <= 60
    ) {
      await createNotificationSafe({
        userId: fav.user.id,
        matchId: match.id,
        dedupeKey: `STARTING_SOON:${match.id}`,
        type: NotificationType.STARTING_SOON,
        title: `Starting Soon: ${matchTitle}`,
        message: `${fav.team.name}'s match begins in ${Math.max(
          1,
          Math.round(minutesToStart)
        )} minutes.`,
      });
    }

    // 3. Match started (LIVE)
    if (
      fav.user.notifyLive &&
      match.status === MatchStatus.LIVE &&
      match.previousStatus !== MatchStatus.LIVE
    ) {
      await createNotificationSafe({
        userId: fav.user.id,
        matchId: match.id,
        dedupeKey: `STARTED:${match.id}`,
        type: NotificationType.MATCH_STARTED,
        title: `LIVE NOW: ${matchTitle}`,
        message: match.statusText || `${fav.team.name}'s match is now underway.`,
      });
    }

    // 4. Innings / score update milestone
    if (
      fav.user.notifyLive &&
      match.status === MatchStatus.LIVE &&
      match.currentInnings &&
      match.previousInnings &&
      match.currentInnings > match.previousInnings
    ) {
      await createNotificationSafe({
        userId: fav.user.id,
        matchId: match.id,
        dedupeKey: `INNINGS_${match.currentInnings}:${match.id}`,
        type: NotificationType.SCORE_UPDATE,
        title: `Innings Update: ${matchTitle}`,
        message:
          match.statusText ||
          `Innings ${match.currentInnings} is now underway for ${matchTitle}.`,
      });
    }

    // 5. Match completed & final result
    if (
      fav.user.notifyResult &&
      match.status === MatchStatus.COMPLETED &&
      match.previousStatus !== MatchStatus.COMPLETED
    ) {
      await createNotificationSafe({
        userId: fav.user.id,
        matchId: match.id,
        dedupeKey: `COMPLETED:${match.id}`,
        type: NotificationType.MATCH_COMPLETED,
        title: `Final Result: ${matchTitle}`,
        message: match.resultText || match.statusText || `${matchTitle} has completed.`,
      });
    }
  }
}

export async function generateUpcomingTomorrowNotifications() {
  const now = new Date();
  const horizon = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const upcomingMatches = await prisma.match.findMany({
    where: {
      status: { in: [MatchStatus.UPCOMING, MatchStatus.LIVE] },
      startTime: { gte: new Date(now.getTime() - 60 * 60 * 1000), lte: horizon },
    },
    include: {
      homeTeam: { select: { id: true, name: true } },
      awayTeam: { select: { id: true, name: true } },
    },
  });

  for (const m of upcomingMatches) {
    await generateNotificationsForMatch({
      id: m.id,
      name: m.name,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeTeamName: m.homeTeam.name,
      awayTeamName: m.awayTeam.name,
      startTime: m.startTime,
      status: m.status,
      previousStatus: m.status,
      statusText: m.statusText,
      resultText: m.resultText,
      currentInnings: m.currentInnings,
      previousInnings: m.currentInnings,
    });
  }
}
