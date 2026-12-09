"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { BellRing, CheckCircle2, Loader2, Save } from "lucide-react";
import { SUPPORTED_TIMEZONES } from "@/lib/timezone";

export function SettingsForm({
  initialSettings,
}: {
  initialSettings: {
    timezone: string;
    notificationsEnabled: boolean;
    notifyTomorrow: boolean;
    notifyLive: boolean;
    notifyResult: boolean;
    pushEnabled: boolean;
  };
}) {
  const router = useRouter();
  const [form, setForm] = useState(initialSettings);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [pushNotice, setPushNotice] = useState<string | null>(null);

  async function handleEnablePush() {
    setPushNotice(null);
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPushNotice("Browser notifications are not supported in this browser.");
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === "granted") {
      setForm((prev) => ({ ...prev, pushEnabled: true }));
      setPushNotice("Browser notification permission granted. Save settings to persist.");
    } else {
      setForm((prev) => ({ ...prev, pushEnabled: false }));
      setPushNotice("Browser notification permission was denied or dismissed.");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setMessage("Preferences updated successfully.");
        router.refresh();
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="glass-card max-w-2xl rounded-3xl p-6 space-y-6">
      {message && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {message}
        </div>
      )}

      <div>
        <h2 className="text-base font-semibold text-white">Timezone &amp; Schedule Display</h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Used to bucket Today&apos;s and Tomorrow&apos;s matches automatically.
        </p>
        <select
          value={form.timezone}
          onChange={(e) => setForm({ ...form, timezone: e.target.value })}
          className="mt-3 w-full rounded-xl border border-sky-500/20 bg-slate-900/90 px-3.5 py-2.5 text-sm text-white focus:border-sky-400 focus:outline-none"
        >
          {SUPPORTED_TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3 border-t border-slate-800 pt-5">
        <h2 className="text-base font-semibold text-white">Game-Day Notification Preferences</h2>

        {[
          {
            key: "notificationsEnabled" as const,
            label: "Enable In-App Notifications",
            desc: "Master switch for automatic cricket notifications",
          },
          {
            key: "notifyTomorrow" as const,
            label: "Tomorrow's Match Reminders",
            desc: "Alert when a followed team has a match scheduled tomorrow",
          },
          {
            key: "notifyLive" as const,
            label: "Match Start & Live Updates",
            desc: "Alert when a match is starting soon, goes LIVE, or changes innings",
          },
          {
            key: "notifyResult" as const,
            label: "Final Match Result Alerts",
            desc: "Alert when a followed team's match finishes with the official result",
          },
        ].map((item) => (
          <label
            key={item.key}
            className="flex items-start justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/60 p-3.5 cursor-pointer"
          >
            <div>
              <div className="text-sm font-medium text-white">{item.label}</div>
              <div className="text-xs text-slate-400">{item.desc}</div>
            </div>
            <input
              type="checkbox"
              checked={form[item.key]}
              onChange={(e) =>
                setForm({ ...form, [item.key]: e.target.checked })
              }
              className="mt-1 h-4 w-4 accent-sky-500"
            />
          </label>
        ))}

        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-sm font-medium text-white">
                Browser Push Notifications
              </div>
              <div className="text-xs text-slate-400">
                Requires browser permission; only enabled when permitted.
              </div>
            </div>
            <button
              type="button"
              onClick={handleEnablePush}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-500/30 bg-sky-500/15 px-3 py-1.5 text-xs font-semibold text-sky-300 hover:bg-sky-500/25 cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5" />
              {form.pushEnabled ? "Permission Enabled" : "Enable Browser Alerts"}
            </button>
          </div>
          {pushNotice && <p className="mt-2 text-xs text-sky-300">{pushNotice}</p>}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:opacity-95 disabled:opacity-60 cursor-pointer"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        Save Settings
      </button>
    </form>
  );
}
