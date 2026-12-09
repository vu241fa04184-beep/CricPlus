import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getSyncStatusSummary } from "@/lib/queries";
import { DEFAULT_TIMEZONE } from "@/lib/timezone";

export async function getShellContext() {
  const user = await getCurrentUser();
  const [unreadNotifications, syncStatus] = await Promise.all([
    user
      ? prisma.notification.count({
          where: { userId: user.id, isRead: false },
        })
      : Promise.resolve(0),
    getSyncStatusSummary(),
  ]);

  return {
    user,
    timeZone: user?.timezone || DEFAULT_TIMEZONE,
    unreadNotifications,
    syncStatus,
  };
}
