import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateCosts,
  estimateMemory,
  estimateWorkload,
  exampleInputs,
  money,
  presets,
  recommend,
  type AdvisorInputs,
} from "../lib/advisor";

const close = (actual: number, expected: number, tolerance = 1e-6) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not close to ${expected}`);

const base: AdvisorInputs = { ...exampleInputs };

test("weights use effective bits per weight", () => {
  // 14B parameters at 4.5 effective bits = 7.875 GB
  close(estimateMemory(base).weightsGB, 7.875);
  close(estimateMemory({ ...base, quantization: "16bit" }).weightsGB, 28);
});

test("context cache scales with layers, heads, context, and simultaneous requests", () => {
  const m = estimateMemory(base);
  // 2 (keys and values) x 48 layers x 8 heads x 128 dims x 2 bytes
  assert.equal(m.kvBytesPerToken, 196608);
  close(m.kvCacheGB, (196608 * 16384 * 12) / 1e9);
  const double = estimateMemory({ ...base, peakConcurrent: 24 });
  close(double.kvCacheGB, m.kvCacheGB * 2);
  const halfContext = estimateMemory({ ...base, contextLength: 8192 });
  close(halfContext.kvCacheGB, m.kvCacheGB / 2);
});

test("runtime overhead and machine count", () => {
  const m = estimateMemory(base);
  close(m.runtimeGB, (m.weightsGB + m.kvCacheGB) * 0.15);
  close(m.totalGB, m.weightsGB + m.kvCacheGB + m.runtimeGB);
  assert.equal(m.usablePerMachineGB, 112);
  assert.equal(m.machinesNeeded, Math.ceil(m.totalGB / 112));
  const none = estimateMemory({ ...base, memoryPerMachineGB: 8, systemReserveGB: 16 });
  assert.equal(none.usablePerMachineGB, 0);
  assert.equal(none.machinesNeeded, Infinity);
});

test("workload math", () => {
  const w = estimateWorkload(base);
  assert.equal(w.activeUsers, 100);
  assert.equal(w.requestsPerMonth, 100 * 12 * 21);
  assert.equal(w.inputTokensPerMonth, 25200 * 2000);
  assert.equal(w.outputTokensPerMonth, 25200 * 500);
  // 1,200 requests a day x 25 seconds each, spread over 8 hours
  close(w.averageConcurrent, (1200 * 25) / 28800);
  assert.equal(w.peakOutputTokensPerSecond, 240);
});

test("cloud and local costs", () => {
  const c = estimateCosts(base);
  close(c.cloudMonthly, 50.4 * 3 + 12.6 * 15);
  assert.equal(c.machines, 1);
  assert.equal(c.localCapex, 5000);
  close(c.localEnergyMonthly, (150 * 730 * 0.15) / 1000);
  close(c.localMaintenanceMonthly, (5000 * 0.05) / 12);
  close(c.localOpexMonthly, c.localEnergyMonthly + c.localMaintenanceMonthly + 400);
  assert.equal(c.series.length, 37);
  close(c.series[36].local, c.localTotal);
  close(c.series[36].cloud, c.cloudTotal);
});

test("break-even month, and no break-even when local costs more to run", () => {
  const busy = estimateCosts({ ...base, totalUsers: 5000, opsCostPerMonth: 100 });
  assert.ok(busy.breakEvenMonth !== null);
  const savings = busy.cloudMonthly - busy.localOpexMonthly;
  assert.equal(busy.breakEvenMonth, Math.ceil(busy.localCapex / savings));
  assert.ok(busy.series[busy.breakEvenMonth!].local <= busy.series[busy.breakEvenMonth!].cloud);
  const quiet = estimateCosts({ ...base, totalUsers: 10 });
  assert.equal(quiet.breakEvenMonth, null);
});

test("on-premises never recommends cloud or hybrid", () => {
  for (const p of presets) {
    const r = recommend({ ...p.inputs, privacy: "on-premises" });
    assert.ok(!["cloud", "hybrid"].includes(r.primary), p.id);
    assert.equal(r.options.find((o) => o.id === "cloud")!.status, "excluded");
    assert.equal(r.options.find((o) => o.id === "hybrid")!.status, "excluded");
  }
});

test("asks to resize when the model can't fit the allowed machines", () => {
  const r = recommend({ ...base, privacy: "on-premises", modelClass: "70b", quantization: "16bit", maxMachines: 1 });
  assert.equal(r.primary, "resize");
});

test("standard privacy picks cloud when local never pays off", () => {
  const r = recommend({ ...base, privacy: "standard", totalUsers: 10 });
  assert.equal(r.primary, "cloud");
});

test("a model too large for one machine is split, with the network caveat", () => {
  const i = { ...base, privacy: "on-premises" as const, modelClass: "70b", quantization: "16bit", maxMachines: 8 };
  const m = estimateMemory(i);
  assert.equal(m.mode, "split");
  assert.equal(m.requestsPerMachine, null);
  assert.equal(m.machinesNeeded, Math.ceil(m.totalGB / m.usablePerMachineGB));
  const r = recommend(i);
  assert.equal(r.primary, "multi");
  assert.ok(r.considerations.some((c) => c.includes("don’t behave like one machine")));
});

test("a model that fits but can't hold every conversation runs as copies", () => {
  const i = { ...base, privacy: "on-premises" as const, peakConcurrent: 40, maxMachines: 8 };
  const m = estimateMemory(i);
  assert.equal(m.mode, "replicas");
  const kvPerRequest = ((m.kvBytesPerToken * i.contextLength) / 1e9) * 1.15;
  const perMachine = Math.floor((112 - m.weightsGB * 1.15) / kvPerRequest);
  assert.equal(m.requestsPerMachine, perMachine);
  assert.equal(m.machinesNeeded, Math.ceil(40 / perMachine));
  const r = recommend(i);
  assert.ok(!r.considerations.some((c) => c.includes("don’t behave like one machine")));
  assert.ok(r.considerations.some((c) => c.includes("its own copy")));
});

test("every preset produces finite, positive numbers", () => {
  for (const p of presets) {
    const m = estimateMemory(p.inputs);
    const c = estimateCosts(p.inputs);
    for (const n of [m.totalGB, c.cloudMonthly, c.localCapex, c.localOpexMonthly])
      assert.ok(Number.isFinite(n) && n > 0, `${p.id}: ${n}`);
    assert.ok(recommend(p.inputs).headline.length > 0);
  }
});

test("money formatting", () => {
  assert.equal(money(1234), "$1,234");
  assert.equal(money(45600), "$46K");
  assert.equal(money(2_500_000), "$2.5M");
});
