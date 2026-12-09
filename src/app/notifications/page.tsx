import { redirect } from "next/navigation";
import Link from "next/link";
import { Bell, Settings } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { NotificationPanel } from "@/components/NotificationPanel";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const { user, unreadNotifications } = await getShellContext();
  if (!user) redirect("/login");

  const notifications = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 60,
    include: {
      match: {
        select: {
          id: true,
          name: true,
          status: true,
        },
      },
    },
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
            <Bell className="h-6 w-6 text-sky-400" />
            Game-Day Notifications
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Automatic alerts for tomorrow&apos;s fixtures, match start, score milestones, and final results
          </p>
        </div>

        <Link
          href="/settings"
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:border-sky-500/30"
        >
          <Settings className="h-3.5 w-3.5" />
          Manage Preferences
        </Link>
      </div>

      <NotificationPanel initialNotifications={notifications} />
    </AppShell>
  );
}
