export interface CricApiInfo {
  hitsToday?: number;
  hitsUsed?: number;
  hitsLimit?: number;
  credits?: number;
  server?: number;
  queryTime?: number;
}

export interface CricApiEnvelope<T> {
  apikey?: string;
  data?: T;
  status: string;
  reason?: string;
  info?: CricApiInfo;
  creditsLeft?: number;
}

export interface CricApiTeamInfo {
  name: string;
  shortname?: string;
  img?: string;
}

export interface CricApiScore {
  r?: number;
  w?: number;
  o?: number;
  runs?: number;
  wickets?: number;
  overs?: number;
  inning?: string;
}

export interface CricApiMatch {
  id: string;
  name?: string;
  matchType?: string;
  status?: string;
  venue?: string;
  date?: string;
  dateTimeGMT?: string;
  teams?: string[];
  teamInfo?: CricApiTeamInfo[];
  score?: CricApiScore[];
  series_id?: string;
  fantasyEnabled?: boolean;
  bbbEnabled?: boolean;
  hasSquad?: boolean;
  matchStarted?: boolean;
  matchEnded?: boolean;
  tossWinner?: string;
  tossChoice?: string;
  matchWinner?: string;
  playerOfTheMatch?: string;
}

export interface CricApiSeries {
  id: string;
  name: string;
  startDate?: string;
  endDate?: string;
  odi?: number;
  t20?: number;
  test?: number;
  squads?: number;
  matches?: number;
}

export interface CricApiSeriesInfo {
  info: CricApiSeries;
  matchList?: CricApiMatch[];
}

export interface CricApiStandingRow {
  teamname?: string;
  teamName?: string;
  shortname?: string;
  img?: string;
  matches?: number;
  wins?: number;
  loss?: number;
  losses?: number;
  ties?: number;
  nr?: number;
  pts?: number;
  points?: number;
  nrr?: string | number;
}

export interface CricApiScorecardBattingRow {
  batsman?: { id?: string; name?: string } | string;
  dismissal?: string;
  "dismissal-text"?: string;
  "dismissal-info"?: string;
  r?: number | string;
  R?: number | string;
  b?: number | string;
  B?: number | string;
  "4s"?: number | string;
  "6s"?: number | string;
  sr?: number | string;
  SR?: number | string;
}

export interface CricApiScorecardBowlingRow {
  bowler?: { id?: string; name?: string } | string;
  o?: number | string;
  O?: number | string;
  m?: number | string;
  M?: number | string;
  r?: number | string;
  R?: number | string;
  w?: number | string;
  W?: number | string;
  nb?: number | string;
  NB?: number | string;
  wd?: number | string;
  WD?: number | string;
  eco?: number | string;
  ECO?: number | string;
}

export interface CricApiInningScorecard {
  inning?: string;
  title?: string;
  batting?: CricApiScorecardBattingRow[];
  bowling?: CricApiScorecardBowlingRow[];
  catching?: Array<Record<string, unknown>>;
  extras?: { r?: number; b?: number; lb?: number; w?: number; nb?: number; p?: number };
  totals?: { R?: number; O?: number; W?: number; RR?: number };
  fallOfWickets?: Array<Record<string, unknown>>;
}

export interface CricApiMatchScorecardPayload extends CricApiMatch {
  scorecard?: CricApiInningScorecard[];
}

export interface CricApiPlayerListItem {
  id: string;
  name: string;
  country?: string;
}

export interface CricApiPlayerStat {
  fn: "batting" | "bowling" | string;
  matchtype: string;
  stat: string;
  value: string;
}

export interface CricApiPlayerInfo {
  id: string;
  name: string;
  dateOfBirth?: string;
  role?: string;
  battingStyle?: string;
  bowlingStyle?: string;
  placeOfBirth?: string;
  country?: string;
  playerImg?: string;
  stats?: CricApiPlayerStat[];
}

export interface NormalizedScorecardInning {
  title: string;
  batting: Array<{
    name: string;
    dismissal: string;
    runs: number;
    balls: number;
    fours: number;
    sixes: number;
    strikeRate: number;
  }>;
  bowling: Array<{
    name: string;
    overs: number;
    maidens: number;
    runs: number;
    wickets: number;
    noBalls: number;
    wides: number;
    economy: number;
  }>;
  extras?: {
    total: number;
    byes?: number;
    legByes?: number;
    wides?: number;
    noBalls?: number;
    penalty?: number;
  };
  fallOfWickets?: string[];
  partnerships?: string[];
}
