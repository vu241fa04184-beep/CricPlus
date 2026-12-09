"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  Calendar,
  CalendarClock,
  CalendarDays,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  Radio,
  Settings,
  Trophy,
  User,
  UserRound,
  Users,
  X,
  BarChart3,
} from "lucide-react";
import { useState } from "react";
import { SearchBar } from "@/components/SearchBar";

export interface ShellUser {
  id: string;
  name: string;
  email: string;
  timezone: string;
}

export const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/live", label: "Live Scores", icon: Radio },
  { href: "/today", label: "Today's Matches", icon: Calendar },
  { href: "/tomorrow", label: "Tomorrow's Matches", icon: CalendarClock },
  { href: "/upcoming", label: "Upcoming Fixtures", icon: CalendarDays },
  { href: "/tournaments", label: "Tournaments", icon: Trophy },
  { href: "/standings", label: "Standings & Points", icon: BarChart3 },
  { href: "/teams", label: "Teams", icon: Users },
  { href: "/players", label: "Players", icon: UserRound },
  { href: "/favourites", label: "Favourite Teams", icon: Heart },
  { href: "/notifications", label: "Notifications", icon: Bell },
  { href: "/profile", label: "Profile", icon: User },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar({
  mobileOpen,
  onClose,
}: {
  mobileOpen: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();

  const content = (
    <nav className="flex h-full flex-col gap-1 p-4">
      <div className="mb-4 flex items-center justify-between px-2">
        <Link href="/dashboard" className="flex items-center gap-2.5" onClick={onClose}>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-emerald-500 text-slate-950 shadow-lg shadow-sky-500/20">
            <Activity className="h-5 w-5" />
          </div>
          <div>
            <div className="text-sm font-bold tracking-tight text-white">CricPulse</div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-emerald-400">
              Live Cricket
            </div>
          </div>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 lg:hidden"
          aria-label="Close navigation"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto pr-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                active
                  ? "bg-gradient-to-r from-sky-500/20 to-emerald-500/15 text-sky-300 border border-sky-500/30"
                  : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"
              }`}
            >
              <Icon className={`h-4 w-4 ${active ? "text-sky-400" : "text-slate-500"}`} />
              <span>{item.label}</span>
              {item.href === "/live" && (
                <span className="ml-auto h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              )}
            </Link>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-sky-500/15 bg-slate-900/70 p-3 text-[11px] text-slate-400">
        Exclusively built for Cricket live tracking, fixtures &amp; analytics.
      </div>
    </nav>
  );

  return (
    <>
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64 lg:border-r lg:border-sky-500/15 lg:bg-[#070b17]/95 lg:backdrop-blur-md">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onClose}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-sky-500/20 bg-[#070b17]">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}

export function Navbar({
  user,
  unreadNotifications = 0,
  onOpenMenu,
}: {
  user: ShellUser | null;
  unreadNotifications?: number;
  onOpenMenu: () => void;
}) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-20 border-b border-sky-500/15 bg-[#060a15]/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            type="button"
            onClick={onOpenMenu}
            className="rounded-xl border border-slate-800 bg-slate-900 p-2 text-slate-300 hover:bg-slate-800 lg:hidden"
            aria-label="Open menu"
          >
            <Menu className="h-5 w-5" />
          </button>
          <SearchBar />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {user ? (
            <>
              <Link
                href="/notifications"
                className="relative rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-slate-300 hover:border-sky-500/30 hover:text-white"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-slate-950">
                    {unreadNotifications > 9 ? "9+" : unreadNotifications}
                  </span>
                )}
              </Link>
              <Link
                href="/profile"
                className="hidden sm:flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-sky-500/30"
              >
                <User className="h-3.5 w-3.5 text-sky-400" />
                <span className="max-w-28 truncate">{user.name}</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 text-xs font-medium text-slate-300 hover:border-rose-500/30 hover:text-rose-300 cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="rounded-xl border border-sky-500/30 px-3.5 py-2 text-xs font-semibold text-sky-300 hover:bg-sky-500/10"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400"
              >
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
