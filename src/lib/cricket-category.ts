export type CricketCategoryKey =
  | "INTERNATIONAL"
  | "UNDER_19"
  | "LEAGUES"
  | "DOMESTIC";

export interface CricketCategoryMeta {
  key: CricketCategoryKey;
  label: string;
  subtitle: string;
  badgeClass: string;
}

export const CRICKET_CATEGORIES: CricketCategoryMeta[] = [
  {
    key: "INTERNATIONAL",
    label: "International Cricket",
    subtitle: "Senior Men's & Women's Tests, ODIs, T20Is & ICC Events",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
  },
  {
    key: "UNDER_19",
    label: "Under-19 Cricket",
    subtitle: "U19 World Cup, Bilateral Tours & Youth Internationals",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  },
  {
    key: "LEAGUES",
    label: "T20 & Franchise Leagues",
    subtitle: "IPL, ILT20, WPL, ISPL, BBL, PSL & Franchise T20/T10",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  },
  {
    key: "DOMESTIC",
    label: "Domestic & First-Class",
    subtitle: "First-Class, List A, Provincial & Club Competitions",
    badgeClass: "bg-purple-500/15 text-purple-300 border-purple-500/30",
  },
];

const INTERNATIONAL_COUNTRIES = [
  "india",
  "australia",
  "england",
  "south africa",
  "new zealand",
  "pakistan",
  "sri lanka",
  "bangladesh",
  "west indies",
  "afghanistan",
  "ireland",
  "zimbabwe",
  "netherlands",
  "scotland",
  "namibia",
  "nepal",
  "uae",
  "united arab emirates",
  "oman",
  "usa",
  "canada",
  "italy",
  "jersey",
  "uganda",
  "thailand",
  "bahrain",
  "brazil",
  "botswana",
  "maldives",
  "hong kong",
  "papua new guinea",
];

const LEAGUE_KEYWORDS = [
  "premier league",
  "ipl",
  "ilt20",
  "international league t20",
  "bbl",
  "big bash",
  "psl",
  "cpl",
  "sa20",
  "mlc",
  "wpl",
  "the hundred",
  "super 90",
  "d20",
  "ecs ",
  "t10",
  "ispl",
  "bpl",
  "lpl",
];

const DOMESTIC_KEYWORDS = [
  "4-day",
  "one-day challenge",
  "provincial",
  "ranji",
  "sheffield",
  "county",
  "vijay hazare",
  "syed mushtaq",
  "duleep",
  "irani",
  "plunket",
  "ford trophy",
  "super smash",
  "hbj",
  "invitation xi",
  "division",
];

export function classifyCricketCategory(input: {
  name?: string | null;
  tournamentName?: string | null;
  teamNames?: Array<string | null | undefined>;
}): CricketCategoryKey {
  const haystack = [
    input.name || "",
    input.tournamentName || "",
    ...(input.teamNames || []),
  ]
    .join(" ")
    .toLowerCase();

  // 1. Under-19 always goes into UNDER_19 first
  if (
    haystack.includes("under-19") ||
    haystack.includes("under 19") ||
    /\bu19\b/.test(haystack) ||
    /\bu-19\b/.test(haystack)
  ) {
    return "UNDER_19";
  }

  // 2. Franchise & T20 Leagues
  if (LEAGUE_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return "LEAGUES";
  }

  // 3. Domestic competitions
  if (DOMESTIC_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return "DOMESTIC";
  }

  // 4. International tours, ICC events, or national teams
  if (
    haystack.includes("tour of") ||
    haystack.includes("icc ") ||
    haystack.includes("t20i") ||
    haystack.includes("odi") ||
    haystack.includes("world cup") ||
    haystack.includes("asia cup") ||
    haystack.includes("champions trophy") ||
    haystack.includes("test championship")
  ) {
    return "INTERNATIONAL";
  }

  const matchedNational = (input.teamNames || []).filter((t) => {
    const clean = (t || "").toLowerCase().replace(/\s+women$/, "").replace(/\s+a$/, "").trim();
    return INTERNATIONAL_COUNTRIES.includes(clean);
  });
  if (matchedNational.length >= 2) {
    return "INTERNATIONAL";
  }

  return "DOMESTIC";
}

export function groupItemsByCategory<T>(
  items: T[],
  classifier: (item: T) => CricketCategoryKey
) {
  const grouped = new Map<CricketCategoryKey, T[]>();
  for (const cat of CRICKET_CATEGORIES) {
    grouped.set(cat.key, []);
  }
  for (const item of items) {
    const key = classifier(item);
    grouped.get(key)?.push(item);
  }
  return CRICKET_CATEGORIES.map((meta) => ({
    ...meta,
    items: grouped.get(meta.key) ?? [],
  })).filter((g) => g.items.length > 0);
}
