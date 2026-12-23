import { canon } from "./names.ts";
import type { BookLine, HistMatch, Odds3, Upcoming } from "./types.ts";

const SOURCE_TZ_OFFSET_MINUTES = 60; // Open-Matchday / football-data time convention: fixed UTC+1.
const HOUR = 60 * 60 * 1000;

export function parseCsv(text: string): Record<string, string>[] {
  const src = text.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = "";
  let quoted = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c === '"') {
        if (src[i + 1] === '"') {
          cur += '"';
          i++;
        } else quoted = false;
      } else cur += c;
      continue;
    }
    if (c === '"') quoted = true;
    else if (c === ",") {
      row.push(cur);
      cur = "";
    } else if (c === "\n") {
      row.push(cur);
      rows.push(row);
      row = [];
      cur = "";
    } else if (c !== "\r") cur += c;
  }
  if (cur.length || row.length) {
    row.push(cur);
    rows.push(row);
  }
  if (!rows.length) return [];
  const header = rows[0].map((cell) => cell.trim());
  const out: Record<string, string>[] = [];
  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    if (cells.every((cell) => cell.trim() === "")) continue;
    const obj: Record<string, string> = {};
    for (let c = 0; c < header.length; c++) obj[header[c]] = (cells[c] ?? "").trim();
    out.push(obj);
  }
  return out;
}

function num(value: string | undefined): number | null {
  if (value == null || value.trim() === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function odds3(a: number | null, b: number | null, c: number | null): Odds3 | null {
  if (a == null || b == null || c == null) return null;
  if (a <= 1.01 || b <= 1.01 || c <= 1.01) return null;
  if (a > 40 || b > 40 || c > 40) return null;
  return [a, b, c];
}

function pair(a: number | null, b: number | null): Odds3 | null {
  if (a == null || b == null) return null;
  if (a <= 1.01 || b <= 1.01 || a > 20 || b > 20) return null;
  return [a, b, 0];
}

/**
 * Source feeds store a fixed UTC+1 kickoff wall-clock (not Europe/London DST).
 * Convert that convention to an actual UTC epoch; the UI formats UTC in the
 * viewer's chosen zone (Europe/Istanbul by default).
 */
export function stampFromParts(year: number, month: number, day: number, time: string): {
  date: string;
  time: string;
  ts: number;
} | null {
  if (!year || !month || !day) return null;
  const [hhRaw, miRaw] = (time || "15:00").split(":");
  const hh = Number(hhRaw);
  const mi = Number(miRaw);
  if (!Number.isInteger(hh) || !Number.isInteger(mi) || hh < 0 || hh > 23 || mi < 0 || mi > 59) return null;
  const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  const kick = `${String(hh).padStart(2, "0")}:${String(mi).padStart(2, "0")}`;
  return { date, time: kick, ts: Date.UTC(year, month - 1, day, hh, mi) - SOURCE_TZ_OFFSET_MINUTES * 60_000 };
}

function fromDmy(dmy: string, time: string) {
  const [dd, mm, yyyy] = dmy.split("/").map(Number);
  return stampFromParts(yyyy, mm, dd, time);
}

function fromIso(iso: string, time: string) {
  const [yyyy, mm, dd] = iso.split("-").map(Number);
  return stampFromParts(yyyy, mm, dd, time);
}

export function parseFdMatches(csv: string): HistMatch[] {
  const matches: HistMatch[] = [];
  for (const row of parseCsv(csv)) {
    const hg = num(row.FTHG);
    const ag = num(row.FTAG);
    if (hg == null || ag == null || !row.Date || !row.HomeTeam || !row.AwayTeam) continue;
    const when = fromDmy(row.Date, row.Time || "15:00");
    if (!when) continue;
    matches.push({
      ...when,
      home: row.HomeTeam.trim(),
      away: row.AwayTeam.trim(),
      hg,
      ag,
      // Missing xG stays missing. Goals are never a proxy for xG.
      hxg: num(row.HxG),
      axg: num(row.AxG),
      referee: (row.Referee || "").trim(),
      b365: odds3(num(row.B365H), num(row.B365D), num(row.B365A)),
      avg: odds3(num(row.AvgH), num(row.AvgD), num(row.AvgA)),
      b365c: odds3(num(row.B365CH), num(row.B365CD), num(row.B365CA)),
      ou: pair(num(row["B365>2.5"]), num(row["B365<2.5"])),
      ouc: pair(num(row["B365C>2.5"]), num(row["B365C<2.5"])),
    });
  }
  matches.sort((a, b) => a.ts - b.ts);
  return matches;
}

/** Parse nullable xG from the current Open-Matchday results schema. */
export function parseOpenMatchdayXg(csv: string, league: string): Map<string, { hxg: number; axg: number }> {
  const map = new Map<string, { hxg: number; axg: number }>();
  for (const row of parseCsv(csv)) {
    if (!row.date || !row.home || !row.away) continue;
    const hxg = num(row.home_xg);
    const axg = num(row.away_xg);
    if (hxg == null || axg == null || hxg < 0 || axg < 0) continue;
    const date = row.date.trim();
    const home = canon(league, row.home);
    const away = canon(league, row.away);
    map.set(`${date}|${home}|${away}`, { hxg, axg });
  }
  return map;
}

export function mergeOpenMatchdayXg(matches: HistMatch[], csv: string | null, league: string): HistMatch[] {
  if (!csv) return matches;
  const xg = parseOpenMatchdayXg(csv, league);
  return matches.map((match) => {
    const entry = xg.get(`${match.date}|${canon(league, match.home)}|${canon(league, match.away)}`);
    if (!entry) return match;
    return {
      ...match,
      hxg: match.hxg ?? entry.hxg,
      axg: match.axg ?? entry.axg,
    };
  });
}

export type FdFixture = {
  div: string;
  date: string;
  time: string;
  ts: number;
  home: string;
  away: string;
  b365: Odds3 | null;
};

export function parseFdFixtures(csv: string): FdFixture[] {
  const out: FdFixture[] = [];
  for (const row of parseCsv(csv)) {
    if (!row.Div || !row.Date || !row.HomeTeam || !row.AwayTeam) continue;
    const when = fromDmy(row.Date, row.Time || "15:00");
    if (!when) continue;
    out.push({
      div: row.Div.trim(),
      ...when,
      home: row.HomeTeam.trim(),
      away: row.AwayTeam.trim(),
      b365: odds3(num(row.B365H), num(row.B365D), num(row.B365A)),
    });
  }
  return out;
}

function keyOf(date: string, home: string, away: string) {
  return `${date}|${home}|${away}`;
}

function slug(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function matchSlug(value: string): string {
  const raw = slug(value);
  const aliases: Record<string, string> = {
    "manchester-city": "man-city",
    "manchester-united": "man-united",
    "man-utd": "man-united",
    "nottingham-forest": "nott-m-forest",
    "west-ham-united": "west-ham",
    "newcastle-united": "newcastle",
    "brighton-and-hove-albion": "brighton",
    "tottenham-hotspur": "tottenham",
    "leeds-united": "leeds",
    "wolverhampton-wanderers": "wolves",
    "birmingham-city": "birmingham",
    "blackburn-rovers": "blackburn",
    "derby-county": "derby",
    "preston-north-end": "preston",
    "queens-park-rangers": "qpr",
  };
  return aliases[raw] ?? raw;
}

type MatchIdParts = { date: string; time: string; home: string; away: string };
function decodeMatchId(value: string): MatchIdParts | null {
  const match = value.match(/^[A-Z0-9]+_(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})_(.+)_vs_(.+)$/i);
  if (!match) return null;
  return {
    date: `${match[1]}-${match[2]}-${match[3]}`,
    time: `${match[4]}:${match[5]}`,
    home: match[6]!,
    away: match[7]!,
  };
}

export function buildUpcoming(
  league: string,
  fixtureCsv: string | null,
  oddsFixtureCsv: string | null,
  oddsCsv: string | null,
  known: Set<string>,
  fdFixtures: FdFixture[],
): Upcoming[] {
  const map = new Map<string, Upcoming>();
  const slugIndex = new Map<string, Upcoming>();
  const knownBySlug = new Map<string, string>();
  for (const team of known) knownBySlug.set(matchSlug(team), team);

  const resolveTeam = (raw: string): string | null => {
    const candidate = canon(league, raw);
    if (!known.size) return candidate;
    if (known.has(candidate)) return candidate;
    return knownBySlug.get(matchSlug(raw)) ?? knownBySlug.get(matchSlug(candidate)) ?? null;
  };

  const add = (date: string, time: string, ts: number, homeRaw: string, awayRaw: string) => {
    const home = resolveTeam(homeRaw);
    const away = resolveTeam(awayRaw);
    if (!home || !away) return null;
    const id = keyOf(date, home, away);
    let row = map.get(id);
    if (!row) {
      row = { date, time, ts, home, away, lines: [], over25: null, btts: null };
      map.set(id, row);
      slugIndex.set(`${date}|${matchSlug(home)}|${matchSlug(away)}`, row);
      slugIndex.set(`${date}|${matchSlug(homeRaw)}|${matchSlug(awayRaw)}`, row);
    }
    return row;
  };

  if (fixtureCsv) {
    for (const row of parseCsv(fixtureCsv)) {
      if (!row.date || !row.home || !row.away) continue;
      const when = fromIso(row.date, row.time || "15:00");
      if (!when) continue;
      add(when.date, when.time, when.ts, row.home, row.away);
    }
  }

  const booksByMatch = new Map<string, BookLine[]>();
  if (oddsCsv) {
    for (const row of parseCsv(oddsCsv)) {
      const line = odds3(num(row.home), num(row.draw), num(row.away));
      if (!line || !row.match_id || !row.bookmaker) continue;
      const list = booksByMatch.get(row.match_id) ?? [];
      list.push({ book: row.bookmaker.trim(), h: line[0], d: line[1], a: line[2] });
      booksByMatch.set(row.match_id, list);
    }
  }

  if (oddsFixtureCsv) {
    for (const row of parseCsv(oddsFixtureCsv)) {
      if (!row.date || !row.home || !row.away) continue;
      const when = fromIso(row.date, row.time || "15:00");
      if (!when) continue;
      const item = add(when.date, when.time, when.ts, row.home, row.away);
      if (!item) continue;
      const over = num(row.over25);
      const btts = num(row.btts_yes);
      if (over != null && over > 1.01 && over < 20) item.over25 = over;
      if (btts != null && btts > 1.01 && btts < 20) item.btts = btts;
      const joined = row.match_id ? booksByMatch.get(row.match_id) : undefined;
      if (joined?.length) item.lines = joined;
      else {
        const best = odds3(num(row.home_odds), num(row.draw_odds), num(row.away_odds));
        if (best) item.lines = [{ book: "En iyi fiyat", h: best[0], d: best[1], a: best[2] }];
      }
    }
  }

  // Current Open-Matchday odds files carry a match_id with the team slugs.
  if (oddsCsv) {
    for (const [matchId, lines] of booksByMatch) {
      const parts = decodeMatchId(matchId);
      if (!parts) continue;
      const when = stampFromParts(
        Number(parts.date.slice(0, 4)),
        Number(parts.date.slice(5, 7)),
        Number(parts.date.slice(8, 10)),
        parts.time,
      );
      if (!when) continue;
      const item = slugIndex.get(`${parts.date}|${matchSlug(parts.home)}|${matchSlug(parts.away)}`)
        ?? add(when.date, when.time, when.ts, parts.home, parts.away);
      if (item && lines.length) item.lines = lines;
    }
  }

  for (const fx of fdFixtures) {
    if (fx.div !== league) continue;
    const item = add(fx.date, fx.time, fx.ts, fx.home, fx.away);
    if (!item || !fx.b365) continue;
    if (!item.lines.some((line) => line.book.toLowerCase() === "bet365")) {
      item.lines = [...item.lines, { book: "Bet365", h: fx.b365[0], d: fx.b365[1], a: fx.b365[2] }];
    }
  }

  return [...map.values()].sort((a, b) => a.ts - b.ts);
}
