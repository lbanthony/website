// Pure helpers for the Performance Lab. Safe to import in the browser.
import type { Benchmark } from "./content";

// Percent improvement, positive when the change is better.
export function improvementPct(b: Pick<Benchmark, "before" | "after" | "lowerIsBetter">) {
  if (b.before === 0) return 0;
  const change = ((b.after - b.before) / b.before) * 100;
  return b.lowerIsBetter ? -change : change;
}

export type BenchmarkFilters = Partial<Record<"model" | "hardware" | "runtime" | "technique" | "quantization" | "warm", string>>;

export function filterBenchmarks(list: Benchmark[], filters: BenchmarkFilters) {
  return list.filter((b) =>
    (Object.keys(filters) as (keyof BenchmarkFilters)[]).every((k) => !filters[k] || b[k] === filters[k]),
  );
}

export function filterOptions(list: Benchmark[], key: keyof BenchmarkFilters) {
  return [...new Set(list.map((b) => b[key]).filter((v): v is string => typeof v === "string" && v.length > 0))].sort();
}

const required: (keyof Benchmark)[] = ["model", "hardware", "runtime", "quantization", "warm", "runs", "methodology"];

// What still has to be documented before a result can be marked verified.
export function missingConditions(b: Benchmark) {
  return required.filter((k) => b[k] === undefined || b[k] === "");
}
