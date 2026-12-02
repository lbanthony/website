"use client";

import { useMemo, useState } from "react";
import { filterBenchmarks, filterOptions, improvementPct, missingConditions, type BenchmarkFilters } from "@/lib/benchmark-math";
import type { Benchmark } from "@/lib/content";

const filterDefs: { key: keyof BenchmarkFilters; label: string }[] = [
  { key: "model", label: "Model" },
  { key: "hardware", label: "Hardware" },
  { key: "runtime", label: "Runtime" },
  { key: "technique", label: "Technique" },
  { key: "quantization", label: "Quantization" },
  { key: "warm", label: "Warm or cold" },
];

const statusLabel = { verified: "Verified", preliminary: "Preliminary", unverified: "Unverified · draft" };

function fmt(v: number, unit: string) {
  return unit === "ms" ? `${v.toLocaleString("en-US")} ms` : `${v} tokens/s`;
}

export function PerformanceLab({ benchmarks }: { benchmarks: Benchmark[] }) {
  const [filters, setFilters] = useState<BenchmarkFilters>({});
  const shown = useMemo(() => filterBenchmarks(benchmarks, filters), [benchmarks, filters]);
  const active = filterDefs.filter((f) => filterOptions(benchmarks, f.key).length > 0);

  return (
    <div className="perf">
      {active.length > 0 && (
        <div className="perf-filters" role="group" aria-label="Filter results">
          {active.map((f) => (
            <div className="field" key={f.key}>
              <label htmlFor={`perf-${f.key}`}>{f.label}</label>
              <select
                id={`perf-${f.key}`}
                value={filters[f.key] ?? ""}
                onChange={(e) => setFilters((prev) => ({ ...prev, [f.key]: e.target.value }))}
              >
                <option value="">All</option>
                {filterOptions(benchmarks, f.key).map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </div>
          ))}
          <button type="button" className="reset" onClick={() => setFilters({})}>
            Clear filters
          </button>
        </div>
      )}

      <p className="perf-count" aria-live="polite">
        {shown.length} of {benchmarks.length} experiments shown
      </p>

      {shown.length === 0 ? (
        <p className="perf-empty">No experiments match these filters. Clear a filter to see more.</p>
      ) : (
        <ol className="perf-list">
          {shown.map((b) => {
            const pct = improvementPct(b);
            const max = Math.max(b.before, b.after) || 1;
            const missing = missingConditions(b);
            return (
              <li key={b.id} className={`perf-item perf-item--${b.status}`}>
                <div className="perf-head">
                  <h3>{b.title}</h3>
                  <span className="perf-status mono">{statusLabel[b.status]}</span>
                </div>
                <p className="perf-technique">{b.technique}</p>
                <div
                  className="perf-bars"
                  role="img"
                  aria-label={`Before ${fmt(b.before, b.unit)}, after ${fmt(b.after, b.unit)}: ${Math.round(pct)}% ${pct >= 0 ? "better" : "worse"}.`}
                >
                  <div className="perf-bar">
                    <span className="perf-bar-label mono">Before</span>
                    <span className="perf-bar-track">
                      <span className="perf-bar-fill perf-bar-fill--before" style={{ width: `${(b.before / max) * 100}%` }} />
                    </span>
                    <span className="perf-bar-value">{fmt(b.before, b.unit)}</span>
                  </div>
                  <div className="perf-bar">
                    <span className="perf-bar-label mono">After</span>
                    <span className="perf-bar-track">
                      <span className="perf-bar-fill perf-bar-fill--after" style={{ width: `${(b.after / max) * 100}%` }} />
                    </span>
                    <span className="perf-bar-value">{fmt(b.after, b.unit)}</span>
                  </div>
                </div>
                <p className="perf-change">
                  <strong>{Math.abs(Math.round(pct))}%</strong> {pct >= 0 ? "improvement" : "regression"}
                </p>
                <dl className="perf-conditions">
                  {[
                    ["Model", b.model],
                    ["Hardware", b.hardware],
                    ["Runtime", b.runtime],
                    ["Quantization", b.quantization],
                    ["Context", b.contextLength ? `${b.contextLength.toLocaleString("en-US")} tokens` : undefined],
                    ["Start", b.warm],
                    ["Runs", b.runs ? String(b.runs) : undefined],
                    ["Date", b.date],
                  ]
                    .filter(([, v]) => v)
                    .map(([k, v]) => (
                      <div key={k}>
                        <dt className="mono">{k}</dt>
                        <dd>{v}</dd>
                      </div>
                    ))}
                </dl>
                {b.methodology && <p className="perf-method">{b.methodology}</p>}
                {missing.length > 0 && (
                  <p className="perf-missing">
                    Not yet documented: {missing.join(", ")}. Can’t be published until these are filled in.
                  </p>
                )}
                {b.limitations && b.limitations.length > 0 && (
                  <ul className="perf-limits">
                    {b.limitations.map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
      )}

      <details className="table-toggle">
        <summary>View all results as a table</summary>
        <table>
          <caption className="sr-only">Benchmark results</caption>
          <thead>
            <tr>
              <th scope="col">Experiment</th>
              <th scope="col">Before</th>
              <th scope="col">After</th>
              <th scope="col">Change</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <th scope="row">{b.title}</th>
                <td>{fmt(b.before, b.unit)}</td>
                <td>{fmt(b.after, b.unit)}</td>
                <td>{Math.round(improvementPct(b))}%</td>
                <td>{statusLabel[b.status]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </div>
  );
}
