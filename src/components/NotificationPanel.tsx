"use client";

import { useState } from "react";
import Link from "next/link";
import { Bell, CheckCheck, Circle } from "lucide-react";

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string | Date;
  match?: {
    id: string;
    name: string | null;
    status: string;
  } | null;
}

export function NotificationPanel({
  initialNotifications,
}: {
  initialNotifications: NotificationItem[];
}) {
  const [items, setItems] = useState<NotificationItem[]>(initialNotifications);
  const [busy, setBusy] = useState(false);

  async function markRead(id?: string, markAllRead = false) {
    setBusy(true);
    try {
      const res = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, markAllRead }),
      });
      if (res.ok) {
        setItems((prev) =>
          prev.map((item) =>
            markAllRead || item.id === id ? { ...item, isRead: true } : item
          )
        );
      }
    } finally {
      setBusy(false);
    }
  }

  const unreadCount = items.filter((i) => !i.isRead).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm text-slate-300">
          <Bell className="h-4 w-4 text-sky-400" />
          <span>
            {unreadCount} unread game-day alert{unreadCount === 1 ? "" : "s"}
          </span>
        </div>
        {unreadCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={() => markRead(undefined, true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
          >
            <CheckCheck className="h-3.5 w-3.5" />
            Mark All Read
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          No notifications yet. Follow your favourite cricket teams to automatically receive tomorrow&apos;s match alerts, live start updates, and final results.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`glass-card rounded-2xl p-4 transition ${
                n.isRead ? "opacity-75" : "border-sky-400/40"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    {!n.isRead && (
                      <Circle className="h-2.5 w-2.5 fill-emerald-400 text-emerald-400 shrink-0" />
                    )}
                    <h4 className="text-sm font-semibold text-white">{n.title}</h4>
                  </div>
                  <p className="text-sm text-slate-300">{n.message}</p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-slate-400">
                    <span>
                      {new Date(n.createdAt).toLocaleString("en-IN", {
                        timeZone: "Asia/Kolkata",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                    {n.match && (
                      <Link
                        href={`/matches/${n.match.id}`}
                        className="font-semibold text-sky-400 hover:text-sky-300"
                      >
                        Open Match Center →
                      </Link>
                    )}
                  </div>
                </div>
                {!n.isRead && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => markRead(n.id)}
                    className="shrink-0 rounded-lg border border-slate-700 bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-200 hover:bg-slate-700 cursor-pointer"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
