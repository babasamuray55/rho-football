import assert from "node:assert/strict";
import test from "node:test";
import {
  buildUpcoming,
  mergeOpenMatchdayXg,
  parseFdMatches,
  parseOpenMatchdayXg,
  stampFromParts,
} from "./parse.ts";

const baseFd = [
  "Date,Time,HomeTeam,AwayTeam,FTHG,FTAG,HxG,AxG,Referee,B365H,B365D,B365A,B365CH,B365CD,B365CA",
  "26/12/2026,16:00,Everton,Man City,2,1,,,,2.2,3.3,3.4,2.1,3.4,3.6",
].join("\n");

test("missing xG remains null; goals are not substituted", () => {
  const [match] = parseFdMatches(baseFd);
  assert.ok(match);
  assert.equal(match.hg, 2);
  assert.equal(match.ag, 1);
  assert.equal(match.hxg, null);
  assert.equal(match.axg, null);
});

test("Open-Matchday xG fills only missing xG fields", () => {
  const matches = parseFdMatches(baseFd);
  const om = [
    "date,home,away,home_xg,away_xg",
    "2026-12-26,Everton,Manchester City,1.42,1.17",
  ].join("\n");
  const parsed = parseOpenMatchdayXg(om, "E0");
  assert.equal(parsed.size, 1);
  const merged = mergeOpenMatchdayXg(matches, om, "E0");
  assert.equal(merged[0]?.hxg, 1.42);
  assert.equal(merged[0]?.axg, 1.17);
});

test("fixed UTC+1 source kickoff converts to UTC correctly", () => {
  const stamp = stampFromParts(2026, 12, 26, "16:00");
  assert.ok(stamp);
  assert.equal(new Date(stamp.ts).toISOString(), "2026-12-26T15:00:00.000Z");
  assert.equal(new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(stamp.ts)), "18:00");
});

test("current odds_1x2 match_id joins fixtures with alternate club slugs", () => {
  const fixtures = [
    "date,time,home,away",
    "2026-12-29,20:15,Everton,Man City",
  ].join("\n");
  const odds = [
    "match_id,event_id,bookmaker,home,draw,away,home_open,draw_open,away_open",
    "ENG_20261229T2015_everton_vs_manchester-city,evt1,Book A,3.5,3.4,2.1,3.4,3.3,2.2",
    "ENG_20261229T2015_everton_vs_manchester-city,evt1,Book B,3.4,3.5,2.2,3.3,3.4,2.3",
  ].join("\n");
  const known = new Set(["Everton", "Man City"]);
  const rows = buildUpcoming("E0", fixtures, null, odds, known, []);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.lines.length, 2);
  assert.equal(rows[0]?.home, "Everton");
  assert.equal(rows[0]?.away, "Man City");
});

test("odds match_id can supply a fixture when fixtures feed is absent", () => {
  const odds = [
    "match_id,event_id,bookmaker,home,draw,away,home_open,draw_open,away_open",
    "ENG_20261229T2015_everton_vs_manchester-city,evt1,Book A,3.5,3.4,2.1,3.4,3.3,2.2",
  ].join("\n");
  const known = new Set(["Everton", "Man City"]);
  const rows = buildUpcoming("E0", null, null, odds, known, []);
  assert.equal(rows.length, 1);
  assert.equal(rows[0]?.lines.length, 1);
});
