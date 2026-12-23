import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { analyze } from "../src/lib/football/engine.ts";
import { LEAGUES } from "../src/lib/football/names.ts";
import { buildUpcoming, mergeOpenMatchdayXg, parseFdFixtures, parseFdMatches } from "../src/lib/football/parse.ts";

const read = (path: string) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
};

const fdFix = parseFdFixtures(read("/tmp/fd/fixtures.csv") ?? "");
const inputs = LEAGUES.map((league) => {
  const fdMatches = parseFdMatches(readFileSync(`/tmp/fd/${league.fd}.csv`, "utf8"));
  const matches = mergeOpenMatchdayXg(
    fdMatches,
    read(`/tmp/om/${league.id}_results_2627.csv`),
    league.id,
  );
  const known = new Set<string>();
  for (const match of matches) {
    known.add(match.home);
    known.add(match.away);
  }
  const upcoming = buildUpcoming(
    league.id,
    read(`/tmp/om/${league.id}_fixtures_2627.csv`),
    read(`/tmp/om/${league.id}_odds_fixtures_2627.csv`),
    read(`/tmp/om/${league.id}_odds_1x2_2627.csv`),
    known,
    fdFix,
  );
  console.log(
    league.id,
    "matches",
    matches.length,
    "upcoming",
    upcoming.length,
    "priced",
    upcoming.filter((row) => row.lines.length).length,
  );
  return { id: league.id, matches, upcoming };
});

const t0 = Date.now();
const desk = analyze(inputs, Date.now(), new Set()); // Snapshot generator never emits live value flags.
const flags = desk.picks.filter((pick) => pick.flag);
const watches = desk.picks.filter((pick) => pick.watch);
console.log("analyze ms", Date.now() - t0);
console.log(
  JSON.stringify(
    {
      asOf: desk.asOf,
      picks: desk.picks.length,
      priced: desk.picks.filter((pick) => pick.price).length,
      flags: flags.map((pick) => ({
        m: `${pick.date} ${pick.home} ${pick.away}`,
        side: pick.bestSide,
        ev: pick.bestEv,
        raw: pick.rawBestEv,
        probs: pick.probs,
        blend: pick.blend,
        price: pick.price,
      })),
      watches: watches.slice(0, 6).map((pick) => ({
        m: `${pick.home} ${pick.away}`,
        ev: pick.bestEv,
        raw: pick.rawBestEv,
        side: pick.bestSide,
      })),
      bt: {
        scored: desk.backtest.scored,
        llModel: desk.backtest.logLossModel,
        llMarket: desk.backtest.logLossMarket,
        bets: desk.backtest.bets,
        wins: desk.backtest.wins,
        roi: desk.backtest.roi,
        clv: desk.backtest.avgClv,
        profit: desk.backtest.profit,
        avgOdds: desk.backtest.avgOdds,
        ou: desk.backtest.ou,
        byLeague: desk.backtest.byLeague,
      },
    },
    null,
    2,
  ),
);

const stamp = new Date().toISOString();
const body = `import type { LeagueInput } from "../lib/football/types.ts";\n\nexport const SNAPSHOT_STAMP = ${JSON.stringify(stamp)};\n\nexport const SNAPSHOT: LeagueInput[] = ${JSON.stringify(inputs)};\n`;
mkdirSync(new URL("../src/data", import.meta.url), { recursive: true });
writeFileSync(new URL("../src/data/snapshot.ts", import.meta.url), body);
console.log("wrote snapshot", stamp);
