// =====================================================================
// Case studies and benchmarks: types, and the loaders that decide what
// gets published.
//
// Published content lives in content/*.json and is committed.
// Drafts live in content/drafts/*.json, which git ignores, so unapproved
// or unverified material never reaches the public repository. Drafts load
// only when LAURA_SHOW_DRAFTS=1 is set for a private, local build.
// This module reads files at build time and must only be imported by
// server components.
// =====================================================================

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";

export const showDrafts = process.env.LAURA_SHOW_DRAFTS === "1";

// Paths are relative to the content folder, which keeps build tracing scoped to it.
function readJson<T>(relative: string): T[] {
  const file = path.join(process.cwd(), "content", relative);
  if (!existsSync(file)) return [];
  return JSON.parse(readFileSync(file, "utf8")) as T[];
}

// ---------- Case studies ----------

export type FlowStep = { label: string; detail?: string };

export type CaseStudyPage = {
  slug: string;
  title: string;
  kicker: string;
  status: string; // e.g. "Working prototype", "Reference architecture (hypothetical)"
  timeframe?: string;
  summary: string; // the executive overview, one or two sentences
  overview: { problem: string; audience: string; maturity: string; objective: string };
  contribution: { mine: string[]; team?: string[] };
  architecture?: { caption: string; steps: FlowStep[]; boundary?: string };
  decisions?: { title: string; body: string }[];
  validation?: { method: string; results?: { value: string; label: string; conditions?: string }[]; limitations?: string[] };
  demonstration?: string;
  lessons?: string[];
  draft?: boolean;
  needsInput?: string[]; // shown only in draft builds
};

export function loadCaseStudies(): CaseStudyPage[] {
  const published = readJson<CaseStudyPage>("case-studies.json").map((c) => ({ ...c, draft: false }));
  const drafts = showDrafts
    ? readJson<CaseStudyPage>("drafts/case-studies.json").map((c) => ({ ...c, draft: true }))
    : [];
  return [...published, ...drafts];
}

// ---------- Benchmarks ----------

export type BenchmarkStatus = "verified" | "preliminary" | "unverified";

export type Benchmark = {
  id: string;
  title: string;
  metric: "time-to-first-token" | "tokens-per-second" | "latency";
  unit: "ms" | "tokens/s";
  lowerIsBetter: boolean;
  before: number;
  after: number;
  technique: string;
  model?: string;
  hardware?: string;
  runtime?: string;
  quantization?: string;
  contextLength?: number;
  warm?: "warm" | "cold";
  runs?: number;
  date?: string;
  methodology?: string;
  limitations?: string[];
  status: BenchmarkStatus;
};

// Only verified results are ever published. Anything else needs a draft build.
export function loadBenchmarks(): Benchmark[] {
  const published = readJson<Benchmark>("benchmarks.json").filter((b) => b.status === "verified");
  const drafts = showDrafts ? readJson<Benchmark>("drafts/benchmarks.json") : [];
  return [...published, ...drafts];
}
