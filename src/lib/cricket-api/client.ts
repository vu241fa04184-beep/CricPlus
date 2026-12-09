import type {
  CricApiEnvelope,
  CricApiMatch,
  CricApiMatchScorecardPayload,
  CricApiPlayerInfo,
  CricApiPlayerListItem,
  CricApiSeries,
  CricApiSeriesInfo,
  CricApiStandingRow,
} from "./types";

import { isRapidApiConfigured } from "./rapidapi-client";

const BASE_URL = (process.env.CRICAPI_BASE_URL || "https://api.cricapi.com/v1").replace(/\/$/, "");

interface CacheEntry<T> {
  expiresAt: number;
  value: T;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();

export interface ApiFetchResult<T> {
  ok: boolean;
  configured: boolean;
  data: T | null;
  creditsRemaining?: number;
  hitsToday?: number;
  hitsLimit?: number;
  error?: string;
  rateLimited?: boolean;
}

export function getActiveCricketProvider(): "rapidapi" | "cricapi" | "none" {
  const preferred = process.env.CRICKET_API_PROVIDER?.toLowerCase().trim();
  if (preferred === "cricapi" && isCricApiKeySet()) return "cricapi";
  if (isRapidApiConfigured()) return "rapidapi";
  if (isCricApiKeySet()) return "cricapi";
  return "none";
}

function isCricApiKeySet(): boolean {
  const key = process.env.CRICAPI_KEY?.trim();
  return Boolean(key && key !== "your-cricketdata-api-key");
}

export function isCricketApiConfigured(): boolean {
  return getActiveCricketProvider() !== "none";
}

async function fetchCricApi<T>(
  endpoint: string,
  params: Record<string, string | number | undefined> = {},
  cacheTtlMs = 20_000
): Promise<ApiFetchResult<T>> {
  const apiKey = process.env.CRICAPI_KEY?.trim();
  if (!apiKey || apiKey === "your-cricketdata-api-key") {
    return {
      ok: false,
      configured: false,
      data: null,
      error: "CRICAPI_KEY is not configured in environment variables.",
    };
  }

  const search = new URLSearchParams({ apikey: apiKey });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") {
      search.set(k, String(v));
    }
  }

  const cacheKey = `${endpoint}?${Array.from(search.entries())
    .filter(([k]) => k !== "apikey")
    .map(([k, v]) => `${k}=${v}`)
    .join("&")}`;

  const cached = memoryCache.get(cacheKey) as CacheEntry<ApiFetchResult<T>> | undefined;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const url = `${BASE_URL}/${endpoint}?${search.toString()}`;

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12_000);

    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
      headers: {
        Accept: "application/json",
      },
    });
    clearTimeout(timeout);

    if (response.status === 429) {
      return {
        ok: false,
        configured: true,
        data: null,
        rateLimited: true,
        error: "Cricket API rate limit reached. Waiting for next permitted refresh window.",
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        configured: true,
        data: null,
        error: `Cricket API responded with HTTP ${response.status}`,
      };
    }

    const json = (await response.json()) as CricApiEnvelope<T>;
    const creditsRemaining =
      typeof json.creditsLeft === "number"
        ? json.creditsLeft
        : typeof json.info?.credits === "number"
        ? json.info.credits
        : undefined;

    if (json.status !== "success") {
      const reason = json.reason || "Cricket API returned a non-success status";
      const rateLimited =
        reason.toLowerCase().includes("limit") || reason.toLowerCase().includes("blocked");
      return {
        ok: false,
        configured: true,
        data: null,
        creditsRemaining,
        hitsToday: json.info?.hitsToday,
        hitsLimit: json.info?.hitsLimit,
        rateLimited,
        error: reason,
      };
    }

    const result: ApiFetchResult<T> = {
      ok: true,
      configured: true,
      data: json.data ?? null,
      creditsRemaining,
      hitsToday: json.info?.hitsToday,
      hitsLimit: json.info?.hitsLimit,
    };

    if (cacheTtlMs > 0) {
      memoryCache.set(cacheKey, {
        value: result,
        expiresAt: Date.now() + cacheTtlMs,
      });
    }

    return result;
  } catch (err) {
    const message =
      err instanceof Error
        ? err.name === "AbortError"
          ? "Cricket API request timed out."
          : err.message
        : "Unknown network error contacting Cricket API.";

    return {
      ok: false,
      configured: true,
      data: null,
      error: message,
    };
  }
}

export async function fetchCurrentMatches(offset = 0) {
  return fetchCricApi<CricApiMatch[]>("currentMatches", { offset }, 20_000);
}

export async function fetchAllMatches(offset = 0) {
  return fetchCricApi<CricApiMatch[]>("matches", { offset }, 60_000);
}

export async function fetchMatchInfo(matchId: string) {
  return fetchCricApi<CricApiMatch>("match_info", { id: matchId }, 20_000);
}

export async function fetchMatchScorecard(matchId: string) {
  return fetchCricApi<CricApiMatchScorecardPayload>(
    "match_scorecard",
    { id: matchId },
    20_000
  );
}

export async function fetchSeriesList(offset = 0, search?: string) {
  return fetchCricApi<CricApiSeries[]>("series", { offset, search }, 120_000);
}

export async function fetchSeriesInfo(seriesId: string) {
  return fetchCricApi<CricApiSeriesInfo>("series_info", { id: seriesId }, 120_000);
}

export async function fetchSeriesPoints(seriesId: string) {
  return fetchCricApi<CricApiStandingRow[]>("series_points", { id: seriesId }, 120_000);
}

export async function fetchPlayersList(search?: string, offset = 0) {
  return fetchCricApi<CricApiPlayerListItem[]>("players", { search, offset }, 120_000);
}

export async function fetchPlayerInfo(playerId: string) {
  return fetchCricApi<CricApiPlayerInfo>("players_info", { id: playerId }, 300_000);
}
