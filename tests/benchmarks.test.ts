import assert from "node:assert/strict";
import test from "node:test";
import { filterBenchmarks, filterOptions, improvementPct, missingConditions } from "../lib/benchmark-math";
import type { Benchmark } from "../lib/content";

const sample = (over: Partial<Benchmark>): Benchmark => ({
  id: "x",
  title: "Example",
  metric: "time-to-first-token",
  unit: "ms",
  lowerIsBetter: true,
  before: 1000,
  after: 250,
  technique: "Prompt caching",
  status: "unverified",
  ...over,
});

test("improvement is positive when things get better", () => {
  assert.equal(improvementPct(sample({})), 75);
  assert.equal(improvementPct(sample({ metric: "tokens-per-second", unit: "tokens/s", lowerIsBetter: false, before: 16, after: 21 })), 31.25);
  assert.equal(improvementPct(sample({ before: 100, after: 120 })), -20);
  assert.equal(improvementPct(sample({ before: 0 })), 0);
});

test("filters combine and ignore empty values", () => {
  const list = [
    sample({ id: "a", model: "M1", hardware: "H1", warm: "warm" }),
    sample({ id: "b", model: "M2", hardware: "H1", warm: "cold" }),
    sample({ id: "c", model: "M1", hardware: "H2", warm: "warm" }),
  ];
  assert.deepEqual(filterBenchmarks(list, { model: "M1" }).map((b) => b.id), ["a", "c"]);
  assert.deepEqual(filterBenchmarks(list, { model: "M1", hardware: "H2" }).map((b) => b.id), ["c"]);
  assert.deepEqual(filterBenchmarks(list, { model: "", warm: "cold" }).map((b) => b.id), ["b"]);
  assert.deepEqual(filterOptions(list, "model"), ["M1", "M2"]);
});

test("missing conditions block verification", () => {
  assert.deepEqual(missingConditions(sample({})), ["model", "hardware", "runtime", "quantization", "warm", "runs", "methodology"]);
  const full = sample({ model: "M", hardware: "H", runtime: "R", quantization: "4-bit", warm: "warm", runs: 10, methodology: "Median of 10 runs." });
  assert.deepEqual(missingConditions(full), []);
});
