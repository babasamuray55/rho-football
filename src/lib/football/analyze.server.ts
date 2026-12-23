import { SNAPSHOT, SNAPSHOT_STAMP } from "../../data/snapshot.ts";
import { analyze } from "./engine.ts";
import { LEAGUES } from "./names.ts";
import { buildUpcoming, mergeOpenMatchdayXg, parseFdFixtures, parseFdMatches } from "./parse.ts";
import type { DeskResponse, LeagueDataStatus, LeagueInput, Upcoming } from "./types.ts";

const FD = "https://www.football-data.co.uk/mmz4281/2627";
const OM = "https://raw.githubusercontent.com/oladeeayo/open-matchday/master";
const TTL = 30 * 60 * 1000;
const LIVE_WAIT_MS = 8_500;
const SOURCE_MAX_AGE_MS = 36 * 60 * 60 * 1000;
const SOURCE_FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const HOUR = 60 * 60 * 1000;

let cache: { at: number; result: DeskResponse } | null = null;
let inflight: Promise<DeskResponse | null> | null = null;

type OpenMatchdaySummary = {
  generated_utc?: string;
  leagues?: Array<{ folder?: string; latest?: string }>;
};

function priced(rows: Upcoming[]): number {
  return rows.filter((row) => row.lines.length > 0).length;
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6_500),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; RhoDesk/2.0)" },
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

function parseSummary(value: string | null): OpenMatchdaySummary | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as OpenMatchdaySummary;
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

function snapshotWithCorrectedTimes(): LeagueInput[] {
  // The bundled snapshot was created by the previous UTC+1 parser which treated
  // the source wall-clock as UTC. Remove the one-hour skew once, in memory.
  return SNAPSHOT.map((league) => ({
    ...league,
    matches: league.matches.map((match) => ({ ...match, ts: match.ts - HOUR })),
    upcoming: league.upcoming.map((row) => ({ ...row, ts: row.ts - HOUR })),
  }));
}

async function tryNetwork(): Promise<DeskResponse | null> {
  const summaryPromise = fetchText(`${OM}/build_summary.json`);
  const fdFixturePromise = fetchText("https://www.football-data.co.uk/fixtures.csv");
  const packs = await Promise.all(
    LEAGUES.map(async (league) => {
      const [fd, omResults, fixtures, oddsFixtures, odds] = await Promise.all([
        fetchText(`${FD}/${league.fd}.csv`),
        fetchText(`${OM}/data/${league.om}/results_2627.csv`),
        fetchText(`${OM}/data/${league.om}/fixtures_2627.csv`),
        fetchText(`${OM}/data/${league.om}/odds_fixtures_2627.csv`),
        fetchText(`${OM}/data/${league.om}/odds_1x2_2627.csv`),
      ]);
      return { league, fd, omResults, fixtures, oddsFixtures, odds };
    }),
  );

  const [summaryText, fdFixtureText] = await Promise.all([summaryPromise, fdFixturePromise]);
  const fetchedAt = new Date().toISOString();
  const summary = parseSummary(summaryText);
  const providerGeneratedAt = summary?.generated_utc ?? null;
  const providerLatest = new Map<string, string>();
  for (const row of summary?.leagues ?? []) {
    const folder = row.folder?.replace(/^data\//, "");
    const league = LEAGUES.find((item) => item.om === folder);
    if (league && row.latest) providerLatest.set(league.id, row.latest);
  }

  const fdFixtures = parseFdFixtures(fdFixtureText ?? "");
  const fallbackByLeague = new Map(snapshotWithCorrectedTimes().map((league) => [league.id, league]));
  const leagues: LeagueInput[] = [];
  const dataStatus: LeagueDataStatus[] = [];
  const networkLeagueIds = new Set<string>();
  const signalEligibleLeagueIds = new Set<string>();

  for (const pack of packs) {
    const fallback = fallbackByLeague.get(pack.league.id);
    const parsedFd = pack.fd ? parseFdMatches(pack.fd) : [];
    const fdIsUsable = parsedFd.length >= 40;

    if (!fdIsUsable) {
      if (fallback) {
        leagues.push(fallback);
        dataStatus.push({
          id: pack.league.id,
          mode: "snapshot",
          resultsSource: "snapshot.json (yedek)",
          fixturesSource: "snapshot.json (yedek)",
          oddsSource: "snapshot.json (yedek)",
          resultRows: fallback.matches.length,
          xgRows: fallback.matches.filter((match) => match.hxg != null && match.axg != null).length,
          xgCoverage: fallback.matches.length
            ? fallback.matches.filter((match) => match.hxg != null && match.axg != null).length / fallback.matches.length
            : 0,
          fixtureRows: fallback.upcoming.length,
          pricedFixtures: priced(fallback.upcoming),
          latestResultDate: fallback.matches.at(-1)?.date ?? null,
          fetchedAt: null,
        });
      }
      continue;
    }

    const mergedMatches = mergeOpenMatchdayXg(parsedFd, pack.omResults, pack.league.id);
    const known = new Set<string>();
    for (const match of mergedMatches) {
      known.add(match.home);
      known.add(match.away);
    }
    let upcoming = buildUpcoming(
      pack.league.id,
      pack.fixtures,
      pack.oddsFixtures,
      pack.odds,
      known,
      fdFixtures,
    );
    const networkFixtureCount = upcoming.length;
    const fallbackFixturesUsed = networkFixtureCount === 0 && Boolean(fallback?.upcoming.length);
    if (fallbackFixturesUsed && fallback) upcoming = fallback.upcoming;

    const xgRows = mergedMatches.filter((match) => match.hxg != null && match.axg != null).length;
    const xgCoverage = mergedMatches.length ? xgRows / mergedMatches.length : 0;
    const latestResultDate = providerLatest.get(pack.league.id) ?? mergedMatches.at(-1)?.date ?? null;
    const hasFdFixtures = fdFixtures.some((fixture) => fixture.div === pack.league.fd);
    const fixturesSource = fallbackFixturesUsed
      ? "snapshot.json (yedek fikstür)"
      : pack.fixtures
        ? "Open-Matchday fixtures"
        : hasFdFixtures
          ? "football-data fixtures.csv"
          : "fikstür kaynağı yok";
    const oddsSource = fallbackFixturesUsed
      ? "snapshot.json (yedek oran)"
      : pack.odds && priced(upcoming)
        ? "Open-Matchday odds_1x2 (bookmaker)"
        : pack.oddsFixtures && priced(upcoming)
          ? "Open-Matchday odds fixtures"
          : priced(upcoming)
            ? "football-data Bet365 fixtures"
            : "oran kaynağı yok";
    const statusMode: LeagueDataStatus["mode"] = fallbackFixturesUsed ? "mixed" : "network";

    leagues.push({ id: pack.league.id, matches: mergedMatches, upcoming });
    networkLeagueIds.add(pack.league.id);
    if (!fallbackFixturesUsed) signalEligibleLeagueIds.add(pack.league.id);
    dataStatus.push({
      id: pack.league.id,
      mode: statusMode,
      resultsSource: pack.omResults
        ? "football-data.co.uk + Open-Matchday xG tamamlaması"
        : "football-data.co.uk (xG yalnızca CSV'de varsa)",
      fixturesSource,
      oddsSource,
      resultRows: mergedMatches.length,
      xgRows,
      xgCoverage,
      fixtureRows: upcoming.length,
      pricedFixtures: priced(upcoming),
      latestResultDate,
      fetchedAt,
    });
  }

  if (!networkLeagueIds.size || leagues.length < 6) return null;

  const providerDate = providerGeneratedAt ? new Date(providerGeneratedAt).getTime() : NaN;
  const ageMs = Number.isFinite(providerDate) ? Date.now() - providerDate : NaN;
  const providerStatus: DeskResponse["providerStatus"] = !Number.isFinite(ageMs)
    ? "unknown"
    : ageMs >= -SOURCE_FUTURE_TOLERANCE_MS && ageMs <= SOURCE_MAX_AGE_MS
      ? "fresh"
      : "stale";
  const sourceAgeHours = Number.isFinite(ageMs) ? Math.max(0, ageMs / HOUR) : null;
  const flagEligibleLeagues = providerStatus === "fresh" ? signalEligibleLeagueIds : new Set<string>();
  const allNetwork = dataStatus.length === LEAGUES.length && dataStatus.every((row) => row.mode === "network");
  const allSnapshot = dataStatus.every((row) => row.mode === "snapshot");
  const mode: DeskResponse["mode"] = allNetwork ? "network" : allSnapshot ? "snapshot" : "mixed";
  const desk = analyze(leagues, Date.now(), flagEligibleLeagues);

  return {
    ...desk,
    mode,
    providerStatus,
    sourceAgeHours: sourceAgeHours == null ? null : Math.round(sourceAgeHours * 10) / 10,
    stamp: providerGeneratedAt ?? fetchedAt,
    fetchedAt,
    providerGeneratedAt,
    dataStatus,
  };
}

function fromSnapshot(): DeskResponse {
  const fetchedAt = new Date().toISOString();
  const leagues = snapshotWithCorrectedTimes();
  const dataStatus: LeagueDataStatus[] = leagues.map((league) => {
    const xgRows = league.matches.filter((match) => match.hxg != null && match.axg != null).length;
    return {
      id: league.id,
      mode: "snapshot",
      resultsSource: "snapshot.json (sabit yedek)",
      fixturesSource: "snapshot.json (sabit yedek)",
      oddsSource: "snapshot.json (sabit yedek)",
      resultRows: league.matches.length,
      xgRows,
      xgCoverage: league.matches.length ? xgRows / league.matches.length : 0,
      fixtureRows: league.upcoming.length,
      pricedFixtures: priced(league.upcoming),
      latestResultDate: league.matches.at(-1)?.date ?? null,
      fetchedAt: null,
    };
  });
  return {
    ...analyze(leagues, Date.now(), new Set()),
    mode: "snapshot",
    providerStatus: "unknown",
    sourceAgeHours: null,
    stamp: SNAPSHOT_STAMP,
    fetchedAt,
    providerGeneratedAt: null,
    dataStatus,
  };
}

function ensureNetwork(): Promise<DeskResponse | null> {
  if (!inflight) {
    inflight = tryNetwork()
      .then((result) => {
        if (result) cache = { at: Date.now(), result };
        return result;
      })
      .catch(() => null)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export async function loadAndAnalyze(forceRefresh = false): Promise<DeskResponse> {
  if (!forceRefresh && cache && Date.now() - cache.at < TTL) return cache.result;
  const pending = ensureNetwork();
  if (forceRefresh) {
    const fresh = await pending;
    if (fresh) return fresh;
    if (cache) return cache.result;
    return fromSnapshot();
  }
  const quick = await Promise.race([
    pending,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), LIVE_WAIT_MS)),
  ]);
  if (quick) return quick;
  if (cache) return cache.result;
  return fromSnapshot();
}
