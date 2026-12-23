import assert from "node:assert/strict";
import test from "node:test";
import { judge } from "./engine.ts";

test("judge flags only when positive gap, blended EV, odds and data gate pass", () => {
  const result = judge(0.4, 0.35, 3.2, true);
  assert.equal(result.flag, true);
  assert.ok(result.gap >= 0.04 && result.gap <= 0.12);
  assert.ok(result.ev >= 0.03);
});

test("judge rejects a signal when xG data quality is not verified", () => {
  const result = judge(0.4, 0.35, 3.2, false);
  assert.equal(result.flag, false);
  assert.match(result.reason, /xG kapsamı/);
});

test("judge does not flag an excessive model-market gap", () => {
  const result = judge(0.55, 0.4, 2.5, true);
  assert.equal(result.flag, false);
  assert.equal(result.watch, true);
});

test("judge does not flag a negative model-market gap", () => {
  const result = judge(0.3, 0.36, 3.2, true);
  assert.equal(result.flag, false);
});
