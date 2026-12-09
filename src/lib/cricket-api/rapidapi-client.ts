export interface RapidApiEnvelope<T> {
  status: string;
  response?: T;
  message?: string;
}

export interface RapidApiCompetition {
  cid: number | string;
  title: string;
  abbr?: string;
  type?: string;
  category?: string;
  match_format?: string;
  season?: string;
  status?: string;
  datestart?: string;
  dateend?: string;
  total_matches?: string | number;
  standing_available?: string | number;
  logo_url?: string;
}

export interface RapidApiTeam {
  team_id: number | string;
  name: string;
  short_name?: string;
  logo_url?: string;
  thumb_url?: string;
  scores_full?: string;
  scores?: string;
  overs?: string | number;
}

export interface RapidApiMatch {
  match_id: number | string;
  title?: string;
  short_title?: string;
  subtitle?: string;
  format?: number;
  format_str?: string;
  status: number;
  status_str?: string;
  status_note?: string;
  competition?: RapidApiCompetition;
  teama: RapidApiTeam;
  teamb: RapidApiTeam;
  date_start?: string;
  date_end?: string;
  timestamp_start?: number;
  venue?: {
    name?: string;
    location?: string;
    country?: string;
  };
  equation?: string;
  live?: string;
  result?: string;
  winning_team_id?: number;
  latest_inning_number?: number | null;
  toss?: {
    text?: string;
    winner?: number;
    decision?: number;
  };
}

export interface RapidApiInning {
  iid?: number;
  number: number;
  name: string;
  short_name?: string;
  batting_team_id?: number;
  fielding_team_id?: number;
  scores?: string;
  scores_full?: string;
  batsmen?: Array<{
    name: string;
    how_out?: string;
    runs?: string | number;
    balls_faced?: string | number;
    fours?: string | number;
    sixes?: string | number;
    strike_rate?: string | number;
  }>;
  bowlers?: Array<{
    name: string;
    overs?: string | number;
    maidens?: string | number;
    runs_conceded?: string | number;
    wickets?: string | number;
    noballs?: string | number;
    wides?: string | number;
    econ?: string | number;
  }>;
  fows?: Array<{
    name?: string;
    runs?: string | number;
    balls?: string | number;
    how_out?: string;
    score_at_dismissal?: number;
    overs_at_dismissal?: string | number;
  }>;
  extra_runs?: {
    byes?: number;
    legbyes?: number;
    wides?: number;
    noballs?: number;
    penalty?: string | number;
    total?: number;
  };
}

export interface RapidApiMatchInfo extends RapidApiMatch {
  man_of_the_match?: { name?: string } | string;
  scorecard?: RapidApiMatch & {
    man_of_the_match?: { name?: string } | string;
    innings?: RapidApiInning[];
  };
  live_data?: {
    live_score?: {
      runs?: number;
      overs?: number;
      wickets?: number;
      target?: number | string;
      runrate?: number | string;
      required_runrate?: number | string;
    };
  };
  standings?: {
    standings?: Array<{
      standings?: RapidApiStandingItem[];
    }>;
  };
}

export interface RapidApiStandingItem {
  team_id?: string | number;
  played?: string | number;
  win?: string | number;
  loss?: string | number;
  draw?: string | number;
  nr?: string | number;
  netrr?: string | number;
  points?: string | number;
  team?: {
    tid?: number | string;
    title?: string;
    abbr?: string;
    logo_url?: string;
    thumb_url?: string;
  };
}

export interface RapidApiPlayerItem {
  pid: number | string;
  title: string;
  short_name?: string;
  birthdate?: string;
  birthplace?: string;
  country?: string;
  nationality?: string;
  playing_role?: string;
  batting_style?: string;
  bowling_style?: string;
  profile_image?: string;
  thumb_url?: string;
  logo_url?: string;
}

export interface RapidApiPlayerStatsResponse {
  player: RapidApiPlayerItem;
  batting?: Record<
    string,
    {
      matches?: number | string;
      innings?: number | string;
      runs?: number | string;
      highest?: number | string;
      run100?: number | string;
      run50?: number | string;
      average?: number | string;
      strike?: number | string;
    }
  >;
  bowling?: Record<
    string,
    {
      matches?: number | string;
      innings?: number | string;
      wickets?: number | string;
      bestinning?: string;
      bestmatch?: string;
      econ?: number | string;
      average?: number | string;
    }
  >;
}

const RAPIDAPI_CACHE = new Map<string, { expiresAt: number; value: unknown }>();

export function isRapidApiConfigured(): boolean {
  const key = process.env.RAPIDAPI_KEY?.trim();
  return Boolean(key && key !== "your-rapidapi-key");
}

function getRapidApiHost(): string {
  return process.env.RAPIDAPI_HOST?.trim() || "cricket-live-line-advance.p.rapidapi.com";
}

export interface RapidFetchResult<T> {
  ok: boolean;
  data: T | null;
  creditsRemaining?: number;
  error?: string;
  rateLimited?: boolean;
}

async function fetchRapidApi<T>(
  path: string,
  cacheTtlMs = 45_000
): Promise<RapidFetchResult<T>> {
  const apiKey = process.env.RAPIDAPI_KEY?.trim();
  if (!apiKey || apiKey === "your-rapidapi-key") {
    return { ok: false, data: null, error: "RAPIDAPI_KEY is not configured." };
  }

  const cached = RAPIDAPI_CACHE.get(path) as
    | { expiresAt: number; value: RapidFetchResult<T> }
    | undefined;
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const host = getRapidApiHost();
  const url = `https://${host}${path}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14_000);

    const res = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      cache: "no-store",
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": host,
        Accept: "application/json",
      },
    });
    clearTimeout(timer);

    const remainingHeader = res.headers.get("x-ratelimit-requests-remaining");
    const creditsRemaining =
      remainingHeader !== null && !Number.isNaN(Number(remainingHeader))
        ? Number(remainingHeader)
        : undefined;

    if (res.status === 429) {
      return {
        ok: false,
        data: null,
        creditsRemaining,
        rateLimited: true,
        error: "RapidAPI daily/rate quota reached. Waiting for next permitted refresh.",
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        data: null,
        creditsRemaining,
        error: `RapidAPI responded with HTTP ${res.status}`,
      };
    }

    const json = (await res.json()) as RapidApiEnvelope<T>;
    if (json.status !== "ok") {
      return {
        ok: false,
        data: null,
        creditsRemaining,
        error: json.message || "RapidAPI returned non-ok status",
      };
    }

    const result: RapidFetchResult<T> = {
      ok: true,
      data: json.response ?? null,
      creditsRemaining,
    };

    if (cacheTtlMs > 0) {
      RAPIDAPI_CACHE.set(path, {
        value: result,
        expiresAt: Date.now() + cacheTtlMs,
      });
    }

    return result;
  } catch (err) {
    return {
      ok: false,
      data: null,
      error: err instanceof Error ? err.message : "Network error calling RapidAPI",
    };
  }
}

export async function rapidFetchMatches(
  status?: 1 | 2 | 3 | 4,
  perPaged = 25,
  paged = 1,
  dateRange?: string
) {
  const qs = new URLSearchParams({
    per_paged: String(perPaged),
    paged: String(paged),
  });
  if (status) qs.set("status", String(status));
  if (dateRange) qs.set("date", dateRange);
  return fetchRapidApi<{ items: RapidApiMatch[] }>(`/matches?${qs.toString()}`, status === 3 ? 25_000 : 90_000);
}

export async function rapidFetchMatchInfo(matchId: string | number) {
  return fetchRapidApi<RapidApiMatchInfo>(`/matches/${matchId}/info`, 25_000);
}

export async function rapidFetchCompetitions(year = new Date().getUTCFullYear(), perPage = 25) {
  return fetchRapidApi<{ items: RapidApiCompetition[] }>(
    `/season/${year}/competitionlist?per_page=${perPage}&paged=1`,
    180_000
  );
}

export async function rapidFetchCompetitionMatches(cid: string | number) {
  return fetchRapidApi<{ items: RapidApiMatch[] }>(
    `/competitions/${cid}/matches?per_page=40&paged=1`,
    120_000
  );
}

export async function rapidFetchCompetitionStandings(cid: string | number) {
  return fetchRapidApi<{
    standing_type?: string;
    standings?: Array<{ standings?: RapidApiStandingItem[] }>;
  }>(`/competitions/${cid}/standings`, 180_000);
}

export async function rapidSearchPlayers(search: string) {
  const qs = new URLSearchParams({
    search,
    per_page: "20",
    paged: "1",
  });
  return fetchRapidApi<{ items: RapidApiPlayerItem[] }>(`/players?${qs.toString()}`, 120_000);
}

export async function rapidFetchPlayerStats(playerId: string | number) {
  return fetchRapidApi<RapidApiPlayerStatsResponse>(`/players/${playerId}/stats`, 300_000);
}

export async function rapidFetchIccRankings() {
  return fetchRapidApi<{
    ranks?: {
      teams?: Record<
        string,
        Array<{ rank?: string | number; team?: string; team_id?: string | number }>
      >;
    };
  }>(`/iccranks`, 300_000);
}
