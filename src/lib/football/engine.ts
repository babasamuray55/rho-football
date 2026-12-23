import { MAX_GAP, MIN_EV, MIN_GAP, MAX_ODDS, MIN_ODDS, MODEL_WEIGHT } from "./types.ts";
import type {
  Backtest,
  BookLine,
  CalBucket,
  Desk,
  HistMatch,
  LeagueBt,
  LeagueInput,
  MarketBt,
  Odds3,
  Pick,
  RecentBet,
  Scoreline,
  Side,
  TeamRow,
  Upcoming,
} from "./types.ts";

const HALF_LIFE_DAYS = 90;
const TEAM_PRIOR = 3;
const REF_PRIOR = 12;
const RHO = -0.13;
const MAX_GOALS = 7;
const MIN_GAMES = 6;
const MIN_XG_MATCHES_FOR_FLAG = 60;
const MIN_XG_MATCHES_PER_TEAM_FOR_FLAG = 6;
const MIN_XG_COVERAGE_FOR_FLAG = 0.7;
const DAY = 86_400_000;
const HORIZON = 28 * DAY;

type Model = {
  attack: Record<string, number>;
  defense: Record<string, number>;
  homeAvg: number;
  awayAvg: number;
  refDelta: Record<string, number>;
  xgMatches: number;
  teamXgMatches: Record<string, number>;
};

const logFact: number[] = [0];
function lnFact(n: number): number {
  while (logFact.length <= n) {
    const i = logFact.length;
    logFact.push(logFact[i - 1] + Math.log(i));
  }
  return logFact[n];
}

function poisson(k: number, lambda: number): number {
  if (lambda <= 0) return k === 0 ? 1 : 0;
  return Math.exp(k * Math.log(lambda) - lambda - lnFact(k));
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

function round(n: number, digits = 4): number {
  if (!Number.isFinite(n)) return 0;
  const p = 10 ** digits;
  return Math.round(n * p) / p;
}

function decay(ts: number, cutoff: number): number {
  const days = Math.max(0, (cutoff - ts) / DAY);
  return Math.exp((-Math.LN2 * days) / HALF_LIFE_DAYS);
}

function renorm(rec: Record<string, number>) {
  const vals = Object.values(rec).filter((v) => v > 0);
  if (!vals.length) return;
  const g = Math.exp(vals.reduce((sum, v) => sum + Math.log(v), 0) / vals.length);
  for (const key of Object.keys(rec)) rec[key] = clamp(rec[key] / g, 0.4, 2.6);
}

type SideRow = {
  w: number;
  xg: number;
  opp: string;
  venue: "H" | "A";
  conceded: number;
};

export function fit(matches: HistMatch[], cutoff: number): Model {
  const byTeam = new Map<string, SideRow[]>();
  const add = (team: string, row: SideRow) => {
    const list = byTeam.get(team);
    if (list) list.push(row);
    else byTeam.set(team, [row]);
  };
  let homeW = 12;
  let awayW = 12;
  let homeSum = 12 * 1.42;
  let awaySum = 12 * 1.16;
  const used: HistMatch[] = [];
  const teamXgMatches: Record<string, number> = {};
  for (const match of matches) {
    if (match.ts >= cutoff || match.hxg == null || match.axg == null) continue;
    used.push(match);
    teamXgMatches[match.home] = (teamXgMatches[match.home] ?? 0) + 1;
    teamXgMatches[match.away] = (teamXgMatches[match.away] ?? 0) + 1;
    const w = decay(match.ts, cutoff);
    homeW += w;
    awayW += w;
    homeSum += w * match.hxg;
    awaySum += w * match.axg;
    add(match.home, { w, xg: match.hxg, opp: match.away, venue: "H", conceded: match.axg });
    add(match.away, { w, xg: match.axg, opp: match.home, venue: "A", conceded: match.hxg });
  }
  const homeAvg = homeSum / homeW;
  const awayAvg = awaySum / awayW;
  const teams = [...byTeam.keys()];
  const attack: Record<string, number> = {};
  const defense: Record<string, number> = {};
  for (const team of teams) {
    attack[team] = 1;
    defense[team] = 1;
  }

  for (let iter = 0; iter < 8; iter++) {
    const nextA: Record<string, number> = {};
    for (const team of teams) {
      let num = TEAM_PRIOR;
      let den = TEAM_PRIOR;
      for (const row of byTeam.get(team) ?? []) {
        const base = row.venue === "H" ? homeAvg : awayAvg;
        num += row.w * (row.xg / (base * (defense[row.opp] || 1)));
        den += row.w;
      }
      nextA[team] = num / den;
    }
    renorm(nextA);
    for (const team of teams) attack[team] = nextA[team];

    const nextD: Record<string, number> = {};
    for (const team of teams) {
      let num = TEAM_PRIOR;
      let den = TEAM_PRIOR;
      for (const row of byTeam.get(team) ?? []) {
        const base = row.venue === "H" ? awayAvg : homeAvg;
        num += row.w * (row.conceded / (base * (attack[row.opp] || 1)));
        den += row.w;
      }
      nextD[team] = num / den;
    }
    renorm(nextD);
    for (const team of teams) defense[team] = nextD[team];
  }

  let leagueSum = 0;
  let leagueN = 0;
  const refAcc = new Map<string, { sum: number; n: number }>();
  for (const match of used) {
    if (match.hxg == null || match.axg == null) continue;
    const diff = match.hxg - match.axg;
    leagueSum += diff;
    leagueN += 1;
    if (!match.referee) continue;
    const acc = refAcc.get(match.referee) ?? { sum: 0, n: 0 };
    acc.sum += diff;
    acc.n += 1;
    refAcc.set(match.referee, acc);
  }
  const leagueMean = leagueN ? leagueSum / leagueN : homeAvg - awayAvg;
  const refDelta: Record<string, number> = {};
  for (const [name, acc] of refAcc) {
    refDelta[name] = (acc.n / (acc.n + REF_PRIOR)) * (acc.sum / acc.n - leagueMean);
  }

  return { attack, defense, homeAvg, awayAvg, refDelta, xgMatches: used.length, teamXgMatches };
}

function restMul(days: number | null, congestion: number): number {
  let m = 1;
  if (days != null) {
    if (days <= 3) m *= 0.97;
    else if (days >= 7) m *= 1.008;
  }
  if (congestion >= 3) m *= 0.985;
  return m;
}

type Rest = { days: number | null; congestion: number };

function restOf(schedule: Map<string, number[]>, team: string, ts: number): Rest {
  const arr = schedule.get(team);
  if (!arr || !arr.length) return { days: null, congestion: 0 };
  let i = arr.length - 1;
  while (i >= 0 && arr[i] >= ts) i--;
  if (i < 0) return { days: null, congestion: 0 };
  let congestion = 0;
  for (let j = i; j >= 0; j--) {
    if (ts - arr[j] <= 14 * DAY) congestion += 1;
    else break;
  }
  return { days: (ts - arr[i]) / DAY, congestion };
}

function scheduleOf(matches: HistMatch[]): Map<string, number[]> {
  const map = new Map<string, number[]>();
  const push = (team: string, ts: number) => {
    const arr = map.get(team);
    if (arr) arr.push(ts);
    else map.set(team, [ts]);
  };
  for (const match of matches) {
    push(match.home, match.ts);
    push(match.away, match.ts);
  }
  for (const arr of map.values()) arr.sort((a, b) => a - b);
  return map;
}

function tau(x: number, y: number, lh: number, la: number): number {
  if (x === 0 && y === 0) return 1 - lh * la * RHO;
  if (x === 0 && y === 1) return 1 + lh * RHO;
  if (x === 1 && y === 0) return 1 + la * RHO;
  if (x === 1 && y === 1) return 1 - RHO;
  return 1;
}

export type Projection = {
  lambdaHome: number;
  lambdaAway: number;
  probs: Odds3;
  over25: number;
  btts: number;
  refAdj: number;
  topScores: Scoreline[];
};

export function project(
  model: Model,
  home: string,
  away: string,
  homeRest: Rest,
  awayRest: Rest,
  referee: string,
): Projection {
  let lh =
    model.homeAvg *
    (model.attack[home] ?? 1) *
    (model.defense[away] ?? 1) *
    restMul(homeRest.days, homeRest.congestion);
  let la =
    model.awayAvg *
    (model.attack[away] ?? 1) *
    (model.defense[home] ?? 1) *
    restMul(awayRest.days, awayRest.congestion);
  const refAdj = referee ? (model.refDelta[referee] ?? 0) : 0;
  lh = clamp(lh + refAdj / 2, 0.15, 4.8);
  la = clamp(la - refAdj / 2, 0.15, 4.8);

  let mass = 0;
  const grid: number[][] = [];
  for (let x = 0; x <= MAX_GOALS; x++) {
    grid[x] = [];
    const px = poisson(x, lh);
    for (let y = 0; y <= MAX_GOALS; y++) {
      const p = px * poisson(y, la) * Math.max(0.05, tau(x, y, lh, la));
      grid[x][y] = p;
      mass += p;
    }
  }
  let ph = 0;
  let pd = 0;
  let pa = 0;
  let over = 0;
  let btts = 0;
  const scores: Scoreline[] = [];
  for (let x = 0; x <= MAX_GOALS; x++) {
    for (let y = 0; y <= MAX_GOALS; y++) {
      const p = grid[x][y] / mass;
      if (x > y) ph += p;
      else if (x === y) pd += p;
      else pa += p;
      if (x + y >= 3) over += p;
      if (x > 0 && y > 0) btts += p;
      scores.push({ h: x, a: y, p });
    }
  }
  scores.sort((a, b) => b.p - a.p);
  return {
    lambdaHome: lh,
    lambdaAway: la,
    probs: [ph, pd, pa],
    over25: over,
    btts,
    refAdj,
    topScores: scores.slice(0, 5).map((s) => ({ h: s.h, a: s.a, p: round(s.p) })),
  };
}

function consensus(lines: BookLine[]): {
  fair: Odds3;
  overround: number;
  price: Odds3;
  books: [string, string, string];
} | null {
  let sh = 0;
  let sd = 0;
  let sa = 0;
  let so = 0;
  let n = 0;
  let bh = 0;
  let bd = 0;
  let ba = 0;
  let hb = "";
  let db = "";
  let ab = "";
  for (const line of lines) {
    if (!(line.h > 1.01 && line.d > 1.01 && line.a > 1.01)) continue;
    const ih = 1 / line.h;
    const id = 1 / line.d;
    const ia = 1 / line.a;
    const s = ih + id + ia;
    sh += ih / s;
    sd += id / s;
    sa += ia / s;
    so += s;
    n += 1;
    if (line.h > bh) {
      bh = line.h;
      hb = line.book;
    }
    if (line.d > bd) {
      bd = line.d;
      db = line.book;
    }
    if (line.a > ba) {
      ba = line.a;
      ab = line.book;
    }
  }
  if (!n) return null;
  return {
    fair: [sh / n, sd / n, sa / n],
    overround: so / n - 1,
    price: [bh, bd, ba],
    books: [hb, db, ab],
  };
}

function devig(odds: Odds3 | null): Odds3 | null {
  if (!odds) return null;
  return consensus([{ book: "line", h: odds[0], d: odds[1], a: odds[2] }])?.fair ?? null;
}

function luckMap(matches: HistMatch[], cutoff: number) {
  const map = new Map<string, { gf: number; xgf: number; n: number }>();
  const bump = (team: string, gf: number, xgf: number) => {
    const row = map.get(team) ?? { gf: 0, xgf: 0, n: 0 };
    row.gf += gf;
    row.xgf += xgf;
    row.n += 1;
    map.set(team, row);
  };
  for (const match of matches) {
    if (match.ts >= cutoff || match.hxg == null || match.axg == null) continue;
    bump(match.home, match.hg, match.hxg);
    bump(match.away, match.ag, match.axg);
  }
  return map;
}

function gamesBefore(matches: HistMatch[], team: string, ts: number): number {
  let n = 0;
  for (const match of matches) {
    if (match.ts >= ts) break;
    if (match.home === team || match.away === team) n += 1;
  }
  return n;
}

function selectUpcoming(list: Upcoming[], now: number): Upcoming[] {
  const future = list.filter((row) => row.ts >= now).sort((a, b) => a.ts - b.ts);
  const soon = future.filter((row) => row.ts <= now + HORIZON);
  if (soon.length) return soon;
  if (!future.length) return [];
  const end = future[0].ts + 4 * DAY;
  return future.filter((row) => row.ts <= end);
}

export function judge(modelP: number, fairP: number, odds: number, dataQualityOk = true) {
  const blend = MODEL_WEIGHT * modelP + (1 - MODEL_WEIGHT) * fairP;
  const ev = blend * odds - 1;
  const gap = modelP - fairP;
  const oddsOk = odds >= MIN_ODDS && odds <= MAX_ODDS;
  const flag =
    dataQualityOk &&
    oddsOk &&
    gap >= MIN_GAP &&
    gap <= MAX_GAP &&
    ev >= MIN_EV &&
    blend >= 0.25 &&
    blend <= 0.72;
  const watch =
    dataQualityOk &&
    !flag &&
    gap > MAX_GAP &&
    odds >= MIN_ODDS &&
    odds <= 6.5 &&
    modelP * odds - 1 >= MIN_EV;
  let reason = "İşaret koşulları sağlanmadı";
  if (!dataQualityOk) reason = "Yetersiz xG kapsamı; değer işareti kapalı";
  else if (!oddsOk) reason = `Oran pencere dışında (${MIN_ODDS.toFixed(2)}–${MAX_ODDS.toFixed(2)})`;
  else if (gap < MIN_GAP) reason = "Model-piyasa farkı 4 puanın altında";
  else if (gap > MAX_GAP) reason = "Model-piyasa farkı 12 puanın üzerinde; prior riski";
  else if (ev < MIN_EV) reason = "Karışım EV %3 eşiğinin altında";
  else if (blend < 0.25 || blend > 0.72) reason = "Karışım olasılığı güvenlik aralığının dışında";
  else if (flag) reason = "EV, fark, oran ve xG veri kalitesi koşulları sağlandı";
  return { blend, ev, gap, flag, watch, reason };
}

function makePick(
  league: string,
  row: Upcoming,
  model: Model,
  schedule: Map<string, number[]>,
  luck: Map<string, { gf: number; xgf: number; n: number }>,
  xgCoverage: number,
  allowFlags: boolean,
): Pick {
  const homeRest = restOf(schedule, row.home, row.ts);
  const awayRest = restOf(schedule, row.away, row.ts);
  const proj = project(model, row.home, row.away, homeRest, awayRest, "");
  const book = consensus(row.lines);
  let bestSide: Side | null = null;
  let bestEv: number | null = null;
  let rawBestEv: number | null = null;
  let flag = false;
  let watch = false;
  let judgeReason = "1X2 fiyatı bulunamadı";
  let ev: Odds3 | null = null;
  let blend: Odds3 | null = null;
  if (book) {
    const dataQualityOk = allowFlags
      && model.xgMatches >= MIN_XG_MATCHES_FOR_FLAG
      && xgCoverage >= MIN_XG_COVERAGE_FOR_FLAG
      && (model.teamXgMatches[row.home] ?? 0) >= MIN_XG_MATCHES_PER_TEAM_FOR_FLAG
      && (model.teamXgMatches[row.away] ?? 0) >= MIN_XG_MATCHES_PER_TEAM_FOR_FLAG;
    const judged = [0, 1, 2].map((side) => judge(proj.probs[side], book.fair[side], book.price[side], dataQualityOk));
    blend = [round(judged[0].blend), round(judged[1].blend), round(judged[2].blend)];
    ev = [round(judged[0].ev, 3), round(judged[1].ev, 3), round(judged[2].ev, 3)];
    const flagged = judged.map((item, index) => ({ item, index })).filter(({ item }) => item.flag);
    const watched = judged.map((item, index) => ({ item, index })).filter(({ item }) => item.watch);
    const pool = flagged.length ? flagged : watched.length ? watched : judged.map((item, index) => ({ item, index }));
    pool.sort((a, b) => b.item.ev - a.item.ev);
    const chosen = pool[0]!;
    const bestI = chosen.index;
    bestSide = bestI as Side;
    bestEv = ev[bestI];
    rawBestEv = round(proj.probs[bestI] * book.price[bestI] - 1, 3);
    flag = flagged.length > 0;
    watch = !flag && watched.length > 0;
    judgeReason = chosen.item.reason;
  }
  const lh = luck.get(row.home) ?? { gf: 0, xgf: 0, n: 0 };
  const la = luck.get(row.away) ?? { gf: 0, xgf: 0, n: 0 };
  return {
    id: `${league}|${row.date}|${row.home}|${row.away}`,
    league,
    date: row.date,
    time: row.time,
    ts: row.ts,
    home: row.home,
    away: row.away,
    lambdaHome: round(proj.lambdaHome, 2),
    lambdaAway: round(proj.lambdaAway, 2),
    probs: [round(proj.probs[0]), round(proj.probs[1]), round(proj.probs[2])],
    fair: book ? [round(book.fair[0]), round(book.fair[1]), round(book.fair[2])] : null,
    price: book ? [round(book.price[0], 2), round(book.price[1], 2), round(book.price[2], 2)] : null,
    priceBook: book ? book.books : null,
    overround: book ? round(book.overround, 3) : null,
    ev,
    blend,
    bestSide,
    bestEv,
    rawBestEv,
    flag,
    watch,
    over25: round(proj.over25),
    btts: round(proj.btts),
    overPrice: row.over25,
    bttsPrice: row.btts,
    attackHome: round(model.attack[row.home] ?? 1, 2),
    attackAway: round(model.attack[row.away] ?? 1, 2),
    defenseHome: round(model.defense[row.home] ?? 1, 2),
    defenseAway: round(model.defense[row.away] ?? 1, 2),
    luckHome: lh.n === 0 ? null : round(lh.gf - lh.xgf, 2),
    luckAway: la.n === 0 ? null : round(la.gf - la.xgf, 2),
    xgCoverage: round(xgCoverage, 3),
    judgeReason,
    restHome: homeRest.days == null ? null : round(homeRest.days, 1),
    restAway: awayRest.days == null ? null : round(awayRest.days, 1),
    congestionHome: homeRest.congestion,
    congestionAway: awayRest.congestion,
    refAdj: round(proj.refAdj, 3),
    topScores: proj.topScores,
  };
}

function standings(matches: HistMatch[], model: Model): TeamRow[] {
  const acc = new Map<string, { played: number; xgPlayed: number; pts: number; gf: number; ga: number; xgf: number; xga: number; xgGf: number; xgGa: number }>();
  const ensure = (team: string) => {
    let row = acc.get(team);
    if (!row) {
      row = { played: 0, xgPlayed: 0, pts: 0, gf: 0, ga: 0, xgf: 0, xga: 0, xgGf: 0, xgGa: 0 };
      acc.set(team, row);
    }
    return row;
  };
  for (const match of matches) {
    const home = ensure(match.home);
    const away = ensure(match.away);
    home.played += 1;
    away.played += 1;
    home.gf += match.hg;
    home.ga += match.ag;
    away.gf += match.ag;
    away.ga += match.hg;
    if (match.hxg != null && match.axg != null) {
      home.xgPlayed += 1;
      away.xgPlayed += 1;
      home.xgf += match.hxg;
      home.xga += match.axg;
      away.xgf += match.axg;
      away.xga += match.hxg;
      home.xgGf += match.hg;
      home.xgGa += match.ag;
      away.xgGf += match.ag;
      away.xgGa += match.hg;
    }
    if (match.hg > match.ag) home.pts += 3;
    else if (match.hg < match.ag) away.pts += 3;
    else {
      home.pts += 1;
      away.pts += 1;
    }
  }
  const rows: TeamRow[] = [...acc.entries()].map(([team, row]) => ({
    team,
    played: row.played,
    xgPlayed: row.xgPlayed,
    pts: row.pts,
    gf: row.gf,
    ga: row.ga,
    xgf: row.xgPlayed ? round(row.xgf, 1) : null,
    xga: row.xgPlayed ? round(row.xga, 1) : null,
    attack: round(model.attack[team] ?? 1, 2),
    defense: round(model.defense[team] ?? 1, 2),
    luck: row.xgPlayed ? round(row.xgGf - row.xgGa - (row.xgf - row.xga), 2) : null,
    rankPts: 0,
    rankXg: null,
  }));
  const byPts = [...rows].sort((a, b) => b.pts - a.pts || b.gf - b.ga - (a.gf - a.ga) || b.gf - a.gf);
  byPts.forEach((row, i) => { row.rankPts = i + 1; });
  const byXg = rows.filter((row) => row.xgf != null && row.xga != null)
    .sort((a, b) => (b.xgf! - b.xga!) - (a.xgf! - a.xga!) || b.xgf! - a.xgf!);
  byXg.forEach((row, i) => { row.rankXg = i + 1; });
  rows.sort((a, b) => a.rankPts - b.rankPts);
  return rows;
}

const CAL_EDGES = [0, 0.15, 0.25, 0.35, 0.45, 0.55, 0.65, 0.75, 1.01];
const CAL_LABELS = ["0–15", "15–25", "25–35", "35–45", "45–55", "55–65", "65–75", "75+"];

function calIndex(p: number): number {
  for (let i = 0; i < CAL_EDGES.length - 1; i++) {
    if (p < CAL_EDGES[i + 1]) return i;
  }
  return CAL_LABELS.length - 1;
}

function sideName(side: Side): "1" | "0" | "2" {
  return side === 0 ? "1" : side === 1 ? "0" : "2";
}

type OpenBet = {
  date: string;
  ts: number;
  league: string;
  match: string;
  side: Side;
  odds: number;
  won: boolean;
  pnl: number;
  clv: number | null;
  clvProbability: number | null;
};

function emptyMarket(): { bets: number; profit: number; clvSum: number; clvN: number } {
  return { bets: 0, profit: 0, clvSum: 0, clvN: 0 };
}

function toMarket(row: { bets: number; profit: number; clvSum: number; clvN: number }): MarketBt {
  return {
    bets: row.bets,
    profit: round(row.profit, 2),
    roi: row.bets ? round(row.profit / row.bets, 3) : null,
    clv: row.clvN ? round(row.clvSum / row.clvN, 3) : null,
    clvCount: row.clvN,
  };
}

export function analyze(leagues: LeagueInput[], now: number, flagEligibleLeagues: Set<string> | null = null): Desk {
  const picks: Pick[] = [];
  const teams: Record<string, TeamRow[]> = {};
  const bets: OpenBet[] = [];
  const byLeague = new Map<string, { bets: number; profit: number; clvSum: number; clvN: number }>();
  const ou = emptyMarket();
  const cal = CAL_LABELS.map(() => ({ n: 0, sumP: 0, sumY: 0 }));
  let llModel = 0;
  let llMarket = 0;
  let brierModelSum = 0;
  let brierMarketSum = 0;
  let scored = 0;
  let asOf = "";

  for (const league of leagues) {
    const matches = [...league.matches].sort((a, b) => a.ts - b.ts);
    if (matches.length < 30) continue;
    const last = matches[matches.length - 1];
    if (last && last.date > asOf) asOf = last.date;

    const xgRows = matches.filter((match) => match.hxg != null && match.axg != null).length;
    const xgCoverage = matches.length ? xgRows / matches.length : 0;
    const current = fit(matches, now);
    teams[league.id] = standings(matches, current);
    const schedNow = scheduleOf(matches);
    const luckNow = luckMap(matches, now);
    for (const row of selectUpcoming(league.upcoming, now)) {
      picks.push(makePick(league.id, row, current, schedNow, luckNow, xgCoverage, flagEligibleLeagues == null || flagEligibleLeagues.has(league.id)));
    }

    const days: HistMatch[][] = [];
    for (const match of matches) {
      const prev = days[days.length - 1];
      if (!prev || prev[0].date !== match.date) days.push([match]);
      else prev.push(match);
    }

    const leagueBt = emptyMarket();
    byLeague.set(league.id, leagueBt);

    for (const day of days) {
      const cutoff = day[0].ts;
      const prior = matches.filter((match) => match.ts < cutoff);
      if (prior.length < 40) continue;
      const model = fit(prior, cutoff);
      const schedule = scheduleOf(prior);

      for (const match of day) {
        if (gamesBefore(matches, match.home, match.ts) < MIN_GAMES) continue;
        if (gamesBefore(matches, match.away, match.ts) < MIN_GAMES) continue;
        const proj = project(
          model,
          match.home,
          match.away,
          restOf(schedule, match.home, match.ts),
          restOf(schedule, match.away, match.ts),
          match.referee,
        );
        const actual: Side = match.hg > match.ag ? 0 : match.hg === match.ag ? 1 : 2;
        const fair = devig(match.avg) ?? devig(match.b365);
        if (fair) {
          scored += 1;
          llModel += -Math.log(clamp(proj.probs[actual], 1e-6, 1 - 1e-6));
          llMarket += -Math.log(clamp(fair[actual], 1e-6, 1 - 1e-6));
          for (let side = 0; side < 3; side++) {
            const target = side === actual ? 1 : 0;
            brierModelSum += (proj.probs[side] - target) ** 2;
            brierMarketSum += (fair[side] - target) ** 2;
          }
          for (let side = 0; side < 3; side++) {
            const bucket = cal[calIndex(proj.probs[side])];
            bucket.n += 1;
            bucket.sumP += proj.probs[side];
            if (side === actual) bucket.sumY += 1;
          }
        }

        if (match.b365 && fair) {
          let chosen: { side: Side; odds: number } | null = null;
          let chosenEv = -Infinity;
          const xgCoverageBefore = prior.length ? model.xgMatches / prior.length : 0;
          const dataQualityOk = model.xgMatches >= MIN_XG_MATCHES_FOR_FLAG
            && xgCoverageBefore >= MIN_XG_COVERAGE_FOR_FLAG
            && (model.teamXgMatches[match.home] ?? 0) >= MIN_XG_MATCHES_PER_TEAM_FOR_FLAG
            && (model.teamXgMatches[match.away] ?? 0) >= MIN_XG_MATCHES_PER_TEAM_FOR_FLAG;
          for (let side = 0; side < 3; side++) {
            const call = judge(proj.probs[side], fair[side], match.b365[side], dataQualityOk);
            if (call.flag && call.ev > chosenEv) {
              chosenEv = call.ev;
              chosen = { side: side as Side, odds: match.b365[side] };
            }
          }
          if (chosen) {
            const won = actual === chosen.side;
            const pnl = won ? chosen.odds - 1 : -1;
            const close = match.b365c ? match.b365c[chosen.side] : null;
            const clv = close && close > 1 ? chosen.odds / close - 1 : null;
            const openFair = devig(match.b365);
            const closeFair = devig(match.b365c);
            const clvProbability = openFair && closeFair ? closeFair[chosen.side] - openFair[chosen.side] : null;
            bets.push({
              date: match.date,
              ts: match.ts,
              league: league.id,
              match: `${match.home} – ${match.away}`,
              side: chosen.side,
              odds: chosen.odds,
              won,
              pnl,
              clv,
              clvProbability,
            });
            leagueBt.bets += 1;
            leagueBt.profit += pnl;
            if (clv != null) {
              leagueBt.clvSum += clv;
              leagueBt.clvN += 1;
            }
          }
        }

        if (match.ou && match.ou[0] > 1 && match.ou[1] > 1) {
          const pOver = proj.over25;
          const evOver = pOver * match.ou[0] - 1;
          const evUnder = (1 - pOver) * match.ou[1] - 1;
          const takeOver = evOver >= evUnder;
          const edge = takeOver ? evOver : evUnder;
          const odds = takeOver ? match.ou[0] : match.ou[1];
          if (edge >= 0.04 && odds >= 1.7 && odds <= 2.3) {
            const goals = match.hg + match.ag;
            const won = takeOver ? goals >= 3 : goals <= 2;
            const pnl = won ? odds - 1 : -1;
            const close = match.ouc ? (takeOver ? match.ouc[0] : match.ouc[1]) : null;
            const clv = close && close > 1 ? odds / close - 1 : null;
            ou.bets += 1;
            ou.profit += pnl;
            if (clv != null) {
              ou.clvSum += clv;
              ou.clvN += 1;
            }
          }
        }
      }
    }
  }

  picks.sort((a, b) => {
    const rank = (row: Pick) => (row.flag ? 2 : row.watch ? 1 : row.price ? 0 : -1);
    const ar = rank(a);
    const br = rank(b);
    if (ar !== br) return br - ar;
    const ae = a.bestEv ?? -9;
    const be = b.bestEv ?? -9;
    if (be !== ae) return be - ae;
    return a.ts - b.ts;
  });

  bets.sort((a, b) => a.ts - b.ts);
  let profit = 0;
  let wins = 0;
  let oddsSum = 0;
  let clvSum = 0;
  let clvN = 0;
  let clvProbabilitySum = 0;
  let clvProbabilityN = 0;
  const pnlValues: number[] = [];
  const curve: { i: number; profit: number }[] = [];
  for (const bet of bets) {
    profit += bet.pnl;
    pnlValues.push(bet.pnl);
    if (bet.won) wins += 1;
    oddsSum += bet.odds;
    if (bet.clv != null) {
      clvSum += bet.clv;
      clvN += 1;
    }
    if (bet.clvProbability != null) {
      clvProbabilitySum += bet.clvProbability;
      clvProbabilityN += 1;
    }
    curve.push({ i: curve.length + 1, profit: round(profit, 2) });
  }

  const calibration: CalBucket[] = cal
    .map((bucket, i) => ({
      label: CAL_LABELS[i],
      n: bucket.n,
      predicted: bucket.n ? round(bucket.sumP / bucket.n, 3) : 0,
      actual: bucket.n ? round(bucket.sumY / bucket.n, 3) : 0,
    }))
    .filter((bucket) => bucket.n >= 25);

  const leagueRows: LeagueBt[] = [...byLeague.entries()].map(([league, row]) => ({
    league,
    ...toMarket(row),
  }));

  const recent: RecentBet[] = [...bets]
    .reverse()
    .slice(0, 12)
    .map((bet) => ({
      date: bet.date,
      league: bet.league,
      match: bet.match,
      side: sideName(bet.side),
      odds: round(bet.odds, 2),
      won: bet.won,
      pnl: round(bet.pnl, 2),
      clv: bet.clv == null ? null : round(bet.clv, 3),
    }));

  const pnlMean = bets.length ? profit / bets.length : null;
  const pnlVariance = bets.length > 1 && pnlMean != null
    ? pnlValues.reduce((sum, value) => sum + (value - pnlMean) ** 2, 0) / (bets.length - 1)
    : null;
  const roiMargin = pnlVariance != null ? 1.96 * Math.sqrt(pnlVariance / bets.length) : null;
  const backtest: Backtest = {
    scored,
    logLossModel: scored ? round(llModel / scored, 4) : null,
    logLossMarket: scored ? round(llMarket / scored, 4) : null,
    bets: bets.length,
    wins,
    profit: round(profit, 2),
    roi: bets.length ? round(profit / bets.length, 3) : null,
    avgOdds: bets.length ? round(oddsSum / bets.length, 2) : null,
    avgClv: clvN ? round(clvSum / clvN, 3) : null,
    clvOddsCount: clvN,
    avgClvProbability: clvProbabilityN ? round(clvProbabilitySum / clvProbabilityN, 4) : null,
    clvProbabilityCount: clvProbabilityN,
    // Standard multiclass Brier score: sum over the three mutually exclusive outcomes.
    brierModel: scored ? round(brierModelSum / scored, 4) : null,
    brierMarket: scored ? round(brierMarketSum / scored, 4) : null,
    roiCiLow: roiMargin != null && pnlMean != null ? round(pnlMean - roiMargin, 3) : null,
    roiCiHigh: roiMargin != null && pnlMean != null ? round(pnlMean + roiMargin, 3) : null,
    calibration,
    curve,
    byLeague: leagueRows,
    ou: toMarket(ou),
    recent,
  };

  return { asOf, picks, teams, backtest };
}
