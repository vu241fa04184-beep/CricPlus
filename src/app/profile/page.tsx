import { redirect } from "next/navigation";
import { User } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ProfileForm } from "@/components/ProfileForm";
import { prisma } from "@/lib/prisma";
import { getShellContext } from "@/lib/shell-data";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const { user, unreadNotifications } = await getShellContext();
  if (!user) redirect("/login");

  const favCount = await prisma.favouriteTeam.count({
    where: { userId: user.id },
  });

  return (
    <AppShell user={user} unreadNotifications={unreadNotifications}>
      <div className="mb-6">
        <h1 className="flex items-center gap-2.5 text-2xl font-bold text-white">
          <User className="h-6 w-6 text-sky-400" />
          User Profile
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Member since{" "}
          {new Date(user.createdAt).toLocaleDateString("en-IN", {
            dateStyle: "medium",
          })}{" "}
          • Following {favCount} cricket team{favCount === 1 ? "" : "s"}
        </p>
      </div>

      <ProfileForm
        initialName={user.name}
        email={user.email}
        initialTimezone={user.timezone}
      />
    </AppShell>
  );
}
