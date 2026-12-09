export const DEFAULT_TIMEZONE = process.env.NEXT_PUBLIC_APP_TIMEZONE || "Asia/Kolkata";

export const SUPPORTED_TIMEZONES = [
  { value: "Asia/Kolkata", label: "IST (Asia/Kolkata, UTC+05:30)" },
  { value: "UTC", label: "UTC (Coordinated Universal Time)" },
  { value: "Europe/London", label: "London (Europe/London)" },
  { value: "Australia/Sydney", label: "Sydney (Australia/Sydney)" },
  { value: "Australia/Melbourne", label: "Melbourne (Australia/Melbourne)" },
  { value: "Asia/Dubai", label: "Dubai (Asia/Dubai, UTC+04:00)" },
  { value: "Asia/Karachi", label: "Karachi (Asia/Karachi, UTC+05:00)" },
  { value: "Asia/Colombo", label: "Colombo (Asia/Colombo, UTC+05:30)" },
  { value: "Asia/Dhaka", label: "Dhaka (Asia/Dhaka, UTC+06:00)" },
  { value: "Pacific/Auckland", label: "Auckland (Pacific/Auckland)" },
  { value: "Africa/Johannesburg", label: "Johannesburg (Africa/Johannesburg)" },
  { value: "America/New_York", label: "New York (America/New_York)" },
];

export function sanitizeTimezone(tz?: string | null): string {
  if (!tz) return DEFAULT_TIMEZONE;
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return tz;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

export function getDateKeyInTimezone(date: Date | string, timeZone = DEFAULT_TIMEZONE): string {
  const tz = sanitizeTimezone(timeZone);
  const d = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(d);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function getTodayTomorrowKeys(timeZone = DEFAULT_TIMEZONE): {
  todayKey: string;
  tomorrowKey: string;
  timeZone: string;
} {
  const tz = sanitizeTimezone(timeZone);
  const now = new Date();
  const todayKey = getDateKeyInTimezone(now, tz);
  const tomorrowDate = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const tomorrowKey = getDateKeyInTimezone(tomorrowDate, tz);
  return { todayKey, tomorrowKey, timeZone: tz };
}

export function formatMatchDateTime(
  date: Date | string,
  timeZone = DEFAULT_TIMEZONE
): string {
  const tz = sanitizeTimezone(timeZone);
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatMatchTimeOnly(
  date: Date | string,
  timeZone = DEFAULT_TIMEZONE
): string {
  const tz = sanitizeTimezone(timeZone);
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatRelativeCountdown(targetDate: Date | string): string {
  const target = typeof targetDate === "string" ? new Date(targetDate) : targetDate;
  const diffMs = target.getTime() - Date.now();
  if (diffMs <= 0) return "Starting soon";

  const totalMinutes = Math.floor(diffMs / 60000);
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;

  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
}

export function cricketOversToDecimal(overs: number): number {
  const completed = Math.floor(overs);
  const balls = Math.round((overs - completed) * 10);
  return completed + balls / 6;
}

export function computeRunRate(runs: number, overs: number): number {
  const decimalOvers = cricketOversToDecimal(overs);
  if (decimalOvers <= 0) return 0;
  return Number((runs / decimalOvers).toFixed(2));
}
