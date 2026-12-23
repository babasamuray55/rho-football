export const MIN_EV = 0.03;
export const MODEL_WEIGHT = 0.4;
export const MIN_ODDS = 1.55;
export const MAX_ODDS = 3.6;
export const MIN_GAP = 0.04;
export const MAX_GAP = 0.12;

export type Odds3 = [number, number, number];

export type HistMatch = {
  date: string;
  time: string;
  ts: number;
  home: string;
  away: string;
  hg: number;
  ag: number;
  hxg: number | null;
  axg: number | null;
  referee: string;
  b365: Odds3 | null;
  avg: Odds3 | null;
  b365c: Odds3 | null;
  ou: Odds3 | null;
  ouc: Odds3 | null;
};

export type BookLine = { book: string; h: number; d: number; a: number };

export type Upcoming = {
  date: string;
  time: string;
  ts: number;
  home: string;
  away: string;
  lines: BookLine[];
  over25: number | null;
  btts: number | null;
};

export type LeagueInput = {
  id: string;
  matches: HistMatch[];
  upcoming: Upcoming[];
};

export type Side = 0 | 1 | 2;

export type Scoreline = { h: number; a: number; p: number };

export type Pick = {
  id: string;
  league: string;
  date: string;
  time: string;
  ts: number;
  home: string;
  away: string;
  lambdaHome: number;
  lambdaAway: number;
  probs: Odds3;
  fair: Odds3 | null;
  price: Odds3 | null;
  priceBook: [string, string, string] | null;
  overround: number | null;
  ev: Odds3 | null;
  blend: Odds3 | null;
  bestSide: Side | null;
  bestEv: number | null;
  rawBestEv: number | null;
  flag: boolean;
  watch: boolean;
  over25: number;
  btts: number;
  overPrice: number | null;
  bttsPrice: number | null;
  attackHome: number;
  attackAway: number;
  defenseHome: number;
  defenseAway: number;
  luckHome: number | null;
  luckAway: number | null;
  xgCoverage: number;
  judgeReason: string;
  restHome: number | null;
  restAway: number | null;
  congestionHome: number;
  congestionAway: number;
  refAdj: number;
  topScores: Scoreline[];
};

export type TeamRow = {
  team: string;
  played: number;
  xgPlayed: number;
  pts: number;
  gf: number;
  ga: number;
  xgf: number | null;
  xga: number | null;
  attack: number;
  defense: number;
  luck: number | null;
  rankPts: number;
  rankXg: number | null;
};

export type CalBucket = {
  label: string;
  n: number;
  predicted: number;
  actual: number;
};

export type RecentBet = {
  date: string;
  league: string;
  match: string;
  side: "1" | "0" | "2";
  odds: number;
  won: boolean;
  pnl: number;
  clv: number | null;
};

export type LeagueBt = {
  league: string;
  bets: number;
  profit: number;
  roi: number | null;
  clv: number | null;
  clvCount: number;
};

export type MarketBt = {
  bets: number;
  profit: number;
  roi: number | null;
  clv: number | null;
  clvCount: number;
};

export type Backtest = {
  scored: number;
  logLossModel: number | null;
  logLossMarket: number | null;
  bets: number;
  wins: number;
  profit: number;
  roi: number | null;
  avgOdds: number | null;
  avgClv: number | null;
  clvOddsCount: number;
  avgClvProbability: number | null;
  clvProbabilityCount: number;
  brierModel: number | null;
  brierMarket: number | null;
  roiCiLow: number | null;
  roiCiHigh: number | null;
  calibration: CalBucket[];
  curve: { i: number; profit: number }[];
  byLeague: LeagueBt[];
  ou: MarketBt;
  recent: RecentBet[];
};

export type Desk = {
  asOf: string;
  picks: Pick[];
  teams: Record<string, TeamRow[]>;
  backtest: Backtest;
};

export type LeagueDataStatus = {
  id: string;
  mode: "network" | "mixed" | "snapshot";
  resultsSource: string;
  fixturesSource: string;
  oddsSource: string;
  resultRows: number;
  xgRows: number;
  xgCoverage: number;
  fixtureRows: number;
  pricedFixtures: number;
  latestResultDate: string | null;
  fetchedAt: string | null;
};

export type DeskResponse = Desk & {
  mode: "network" | "mixed" | "snapshot";
  providerStatus: "fresh" | "stale" | "unknown";
  sourceAgeHours: number | null;
  stamp: string;
  fetchedAt: string;
  providerGeneratedAt: string | null;
  dataStatus: LeagueDataStatus[];
};
