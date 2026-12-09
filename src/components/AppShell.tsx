"use client";

import { useState } from "react";
import { Navbar, Sidebar, type ShellUser } from "@/components/Navbar";

export function AppShell({
  user,
  unreadNotifications = 0,
  children,
}: {
  user: ShellUser | null;
  unreadNotifications?: number;
  children: React.ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#050811] text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} />
      <div className="lg:pl-64 flex min-h-screen flex-col">
        <Navbar
          user={user}
          unreadNotifications={unreadNotifications}
          onOpenMenu={() => setMobileOpen(true)}
        />
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>
    </div>
  );
}
