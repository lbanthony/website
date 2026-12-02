"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import {
  estimateCosts,
  estimateMemory,
  estimateWorkload,
  exampleInputs,
  modelClasses,
  money,
  presets,
  quantizations,
  recommend,
  round1,
  tokens,
  type AdvisorInputs,
  type CostEstimate,
  type MemoryEstimate,
  type OptionStatus,
  type Privacy,
} from "@/lib/advisor";

type NumberKey = {
  [K in keyof AdvisorInputs]: AdvisorInputs[K] extends number ? K : never;
}[keyof AdvisorInputs];

type FieldDef = {
  key: NumberKey;
  label: string;
  help: string;
  min: number;
  max: number;
  step?: number;
  prefix?: string;
  suffix?: string;
};

const workloadFields: FieldDef[] = [
  { key: "totalUsers", label: "People with access", help: "Everyone who could use the assistant.", min: 1, max: 1000000 },
  { key: "activeShare", label: "Active on a typical day", help: "Share of those people who use it on a working day.", min: 1, max: 100, suffix: "%" },
  { key: "requestsPerActiveUser", label: "Requests per active person", help: "Questions or tasks each active person sends per day.", min: 1, max: 1000 },
  { key: "inputTokens", label: "Input tokens per request", help: "Prompt plus any documents sent with it. A token is roughly three quarters of a word.", min: 1, max: 1000000 },
  { key: "outputTokens", label: "Output tokens per request", help: "Length of each answer.", min: 1, max: 100000 },
  { key: "workingDays", label: "Working days per month", help: "Days the assistant is in use.", min: 1, max: 31 },
  { key: "workingHours", label: "Working hours per day", help: "Hours over which daily requests are spread.", min: 1, max: 24 },
  { key: "peakConcurrent", label: "Requests at the busiest moment", help: "How many answers are being generated at the same time at peak. This drives memory more than anything else.", min: 1, max: 10000 },
  { key: "targetTokensPerSecond", label: "Answer speed each person sees", help: "Tokens per second per request. About 20 reads comfortably.", min: 1, max: 500, suffix: "tokens/s" },
];

const modelFields: FieldDef[] = [
  { key: "contextLength", label: "Context per request", help: "Tokens held in memory for each request, including documents. The estimate assumes every busy request uses all of it.", min: 512, max: 1000000, step: 512, suffix: "tokens" },
  { key: "kvCacheBits", label: "Context cache precision", help: "16 is typical. Some runtimes can store the cache at 8 bits to halve its size.", min: 4, max: 32, suffix: "bits" },
  { key: "runtimeOverheadPct", label: "Runtime overhead", help: "Working buffers and fragmentation, as a share of model and cache memory.", min: 0, max: 100, suffix: "%" },
];

const hardwareFields: FieldDef[] = [
  { key: "memoryPerMachineGB", label: "Memory per machine", help: "Total memory available to the model on each machine.", min: 8, max: 4096, suffix: "GB" },
  { key: "systemReserveGB", label: "Reserved for the system", help: "Memory kept for the operating system and other services on each machine.", min: 0, max: 512, suffix: "GB" },
  { key: "maxMachines", label: "Most machines you'd run", help: "Upper limit for the local option.", min: 1, max: 64 },
  { key: "hardwareCostPerMachine", label: "Cost per machine", help: "Purchase price. Enter a current quote.", min: 0, max: 1000000, prefix: "$" },
  { key: "powerWattsPerMachine", label: "Average power draw", help: "Average, not peak, power per machine.", min: 0, max: 5000, suffix: "W" },
  { key: "poweredHoursPerMonth", label: "Powered hours per month", help: "730 means always on.", min: 0, max: 744 },
  { key: "energyPricePerKWh", label: "Electricity price", help: "Per kilowatt hour.", min: 0, max: 5, step: 0.01, prefix: "$" },
  { key: "maintenancePctPerYear", label: "Maintenance per year", help: "Repairs and support, as a share of hardware cost.", min: 0, max: 100, suffix: "%" },
  { key: "opsCostPerMonth", label: "Operations per month", help: "People time for updates, monitoring, and support. Often the largest local cost.", min: 0, max: 10000000, prefix: "$" },
];

const cloudFields: FieldDef[] = [
  { key: "cloudInputPricePerM", label: "Input price", help: "Per million input tokens. The default is an example, not a quote.", min: 0, max: 1000, step: 0.01, prefix: "$" },
  { key: "cloudOutputPricePerM", label: "Output price", help: "Per million output tokens. The default is an example, not a quote.", min: 0, max: 1000, step: 0.01, prefix: "$" },
];

const privacyOptions: { id: Privacy; label: string; help: string }[] = [
  { id: "standard", label: "Standard", help: "Any approved provider is fine." },
  { id: "sensitive", label: "Sensitive", help: "Prefer private infrastructure where practical." },
  { id: "on-premises", label: "Must stay on premises", help: "No data may leave your own hardware." },
];

const statusLabels: Record<OptionStatus, string> = {
  suggested: "Best fit",
  viable: "Viable",
  caution: "Possible, with caveats",
  excluded: "Ruled out",
};

function NumberField({ field, value, onChange }: { field: FieldDef; value: number; onChange: (n: number) => void }) {
  const id = useId();
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const parsed = Number(text);
  const invalid = text.trim() === "" || !Number.isFinite(parsed) || parsed < field.min || parsed > field.max;
  return (
    <div className={`field ${invalid ? "is-invalid" : ""}`}>
      <label htmlFor={id}>{field.label}</label>
      <div className="field-input">
        {field.prefix && <span aria-hidden="true">{field.prefix}</span>}
        <input
          id={id}
          type="number"
          inputMode="decimal"
          min={field.min}
          max={field.max}
          step={field.step ?? 1}
          value={text}
          aria-invalid={invalid}
          aria-describedby={`${id}-help${invalid ? ` ${id}-error` : ""}`}
          onChange={(e) => {
            setText(e.target.value);
            const n = Number(e.target.value);
            if (e.target.value.trim() !== "" && Number.isFinite(n) && n >= field.min && n <= field.max) onChange(n);
          }}
        />
        {field.suffix && <span aria-hidden="true">{field.suffix}</span>}
      </div>
      <p id={`${id}-help`} className="field-help">
        {field.help}
      </p>
      {invalid && (
        <p id={`${id}-error`} className="field-error" role="alert">
          Enter a number from {field.min.toLocaleString("en-US")} to {field.max.toLocaleString("en-US")}.
        </p>
      )}
    </div>
  );
}

function niceStep(max: number, steps = 5) {
  const raw = max / steps;
  const mag = 10 ** Math.floor(Math.log10(raw || 1));
  const norm = raw / mag;
  return (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
}

function CostChart({ costs, months }: { costs: CostEstimate; months: number }) {
  const W = 640;
  const H = 300;
  const pad = { l: 64, r: 20, t: 20, b: 40 };
  const maxY = Math.max(...costs.series.map((p) => Math.max(p.cloud, p.local)), 1);
  const step = niceStep(maxY);
  const top = Math.ceil(maxY / step) * step;
  const x = (m: number) => pad.l + (m / months) * (W - pad.l - pad.r);
  const y = (v: number) => H - pad.b - (v / top) * (H - pad.t - pad.b);
  const line = (key: "cloud" | "local") =>
    costs.series.map((p, i) => `${i ? "L" : "M"}${x(p.month).toFixed(1)},${y(p[key]).toFixed(1)}`).join("");
  const monthStep = months > 36 ? 12 : 6;
  const be = costs.breakEvenMonth;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label={`Cumulative cost over ${months} months. Cloud ends at ${money(costs.cloudTotal)}, local at ${money(costs.localTotal)}.${be !== null && be <= months ? ` Local becomes cheaper after month ${be}.` : ""}`}>
      {Array.from({ length: Math.round(top / step) + 1 }, (_, k) => k * step).map((v) => (
        <g key={v}>
          <line x1={pad.l} x2={W - pad.r} y1={y(v)} y2={y(v)} className="chart-grid" />
          <text x={pad.l - 10} y={y(v) + 4} textAnchor="end" className="chart-tick">
            {money(v)}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(months / monthStep) + 1 }, (_, k) => k * monthStep).map((m) => (
        <text key={m} x={x(m)} y={H - pad.b + 22} textAnchor="middle" className="chart-tick">
          {m}
        </text>
      ))}
      <text x={W - pad.r} y={H - 4} textAnchor="end" className="chart-tick">
        months
      </text>
      {be !== null && be <= months && (
        <g>
          <line x1={x(be)} x2={x(be)} y1={pad.t} y2={H - pad.b} className="chart-marker" />
          <text
            x={x(be) > W * 0.7 ? x(be) - 6 : x(be) + 6}
            y={pad.t + 12}
            textAnchor={x(be) > W * 0.7 ? "end" : "start"}
            className="chart-note"
          >
            Break-even ≈ month {be}
          </text>
        </g>
      )}
      <path d={line("cloud")} className="chart-line chart-line--cloud" />
      <path d={line("local")} className="chart-line chart-line--local" />
    </svg>
  );
}

function MemoryBar({ memory }: { memory: MemoryEstimate }) {
  const parts = [
    { label: "Model weights", value: memory.weightsGB, className: "seg-weights" },
    { label: "Context cache", value: memory.kvCacheGB, className: "seg-kv" },
    { label: "Runtime overhead", value: memory.runtimeGB, className: "seg-runtime" },
  ];
  const scale = Math.max(memory.totalGB, memory.usablePerMachineGB) || 1;
  const capacityPct = (memory.usablePerMachineGB / scale) * 100;
  return (
    <div className="memory">
      <div
        className="memory-bar"
        role="img"
        aria-label={`About ${round1(memory.totalGB)} GB needed: ${parts.map((p) => `${p.label.toLowerCase()} ${round1(p.value)} GB`).join(", ")}. One machine has ${round1(memory.usablePerMachineGB)} GB usable.`}
      >
        {parts.map((p) => (
          <span key={p.label} className={p.className} style={{ width: `${(p.value / scale) * 100}%` }} />
        ))}
        <span
          className={`memory-capacity ${capacityPct > 70 ? "label-left" : ""}`}
          style={{ left: `${Math.min(capacityPct, 100)}%` }}
          aria-hidden="true"
        >
          <span>One machine</span>
        </span>
      </div>
      <ul className="memory-legend">
        {parts.map((p) => (
          <li key={p.label}>
            <span className={`swatch ${p.className}`} aria-hidden="true" />
            {p.label} <strong>{round1(p.value)} GB</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Advisor() {
  const [presetId, setPresetId] = useState(presets[0].id);
  const [inputs, setInputs] = useState<AdvisorInputs>(presets[0].inputs);
  const set = <K extends keyof AdvisorInputs>(key: K, value: AdvisorInputs[K]) =>
    setInputs((prev) => ({ ...prev, [key]: value }));

  const memory = useMemo(() => estimateMemory(inputs), [inputs]);
  const workload = useMemo(() => estimateWorkload(inputs), [inputs]);
  const costs = useMemo(() => estimateCosts(inputs, memory, workload), [inputs, memory, workload]);
  const rec = useMemo(() => recommend(inputs), [inputs]);
  const months = Math.max(1, Math.round(inputs.evaluationMonths));
  const preset = presets.find((p) => p.id === presetId);

  const loadPreset = (id: string) => {
    setPresetId(id);
    setInputs((presets.find((p) => p.id === id) ?? { inputs: exampleInputs }).inputs);
  };

  const fieldset = (title: string, fields: FieldDef[], extra?: React.ReactNode, open = true) => (
    <details className="advisor-section" open={open}>
      <summary>{title}</summary>
      <fieldset className="advisor-group">
        <legend className="sr-only">{title}</legend>
        {extra}
        {fields.map((f) => (
          <NumberField key={f.key} field={f} value={inputs[f.key]} onChange={(n) => set(f.key, n)} />
        ))}
      </fieldset>
    </details>
  );

  return (
    <div className="advisor">
      <div className="advisor-presets">
        <label htmlFor="advisor-preset" className="mono">
          Example scenario
        </label>
        <div className="preset-row">
          <select id="advisor-preset" value={presetId} onChange={(e) => loadPreset(e.target.value)}>
            {presets.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <button type="button" className="reset" onClick={() => loadPreset(presetId)}>
            <RotateCcw size={15} aria-hidden="true" />
            Reset
          </button>
        </div>
        {preset && <p className="preset-summary">{preset.summary} Fictional organization and workload.</p>}
      </div>

      <div className="advisor-grid">
        <form className="advisor-inputs" aria-label="Workload and cost assumptions" onSubmit={(e) => e.preventDefault()}>
          {fieldset("Workload", workloadFields)}
          {fieldset(
            "Model",
            modelFields,
            <>
              <div className="field">
                <label htmlFor="advisor-model">Model size</label>
                <select id="advisor-model" value={inputs.modelClass} onChange={(e) => set("modelClass", e.target.value)} aria-describedby="advisor-model-help">
                  {modelClasses.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label} ({m.layers} layers)
                    </option>
                  ))}
                </select>
                <p id="advisor-model-help" className="field-help">
                  Shapes are typical of open-weight models. Check your model’s own settings.
                </p>
              </div>
              <div className="field">
                <label htmlFor="advisor-quant">Quantization</label>
                <select id="advisor-quant" value={inputs.quantization} onChange={(e) => set("quantization", e.target.value)} aria-describedby="advisor-quant-help">
                  {quantizations.map((q) => (
                    <option key={q.id} value={q.id}>
                      {q.label}
                    </option>
                  ))}
                </select>
                <p id="advisor-quant-help" className="field-help">
                  Fewer bits per weight means less memory, sometimes with lower quality. Test it on your own tasks.
                </p>
              </div>
            </>,
            false,
          )}
          {fieldset("Local hardware and operations", hardwareFields, undefined, false)}
          {fieldset("Cloud pricing", cloudFields)}
          <details className="advisor-section" open>
          <summary>Requirements</summary>
          <fieldset className="advisor-group">
            <legend className="sr-only">Requirements</legend>
            <div className="field" role="radiogroup" aria-labelledby="privacy-label">
              <p id="privacy-label" className="field-label">
                Privacy requirement
              </p>
              {privacyOptions.map((o) => (
                <label key={o.id} className="radio">
                  <input type="radio" name="privacy" value={o.id} checked={inputs.privacy === o.id} onChange={() => set("privacy", o.id)} />
                  <span>
                    {o.label}
                    <span className="field-help">{o.help}</span>
                  </span>
                </label>
              ))}
            </div>
            <NumberField
              field={{ key: "evaluationMonths", label: "Evaluation period", help: "How long to compare costs over.", min: 1, max: 120, suffix: "months" }}
              value={inputs.evaluationMonths}
              onChange={(n) => set("evaluationMonths", n)}
            />
          </fieldset>
          </details>
        </form>

        <section className="advisor-results" aria-labelledby="results-title">
          <h2 id="results-title" className="mono">
            Estimate
          </h2>
          <p className="result-headline" aria-live="polite">
            {rec.headline}
          </p>

          <ul className="options">
            {rec.options.map((o) => (
              <li key={o.id} className={`option option--${o.status}`}>
                <span className="option-name">{o.label}</span>
                <span className="option-status mono">{statusLabels[o.status]}</span>
                <span className="option-note">{o.note}</span>
              </li>
            ))}
          </ul>

          <dl className="figures">
            <div>
              <dt>Tokens per month</dt>
              <dd>{tokens(workload.inputTokensPerMonth + workload.outputTokensPerMonth)}</dd>
            </div>
            <div>
              <dt>Cloud per month</dt>
              <dd>{money(costs.cloudMonthly)}</dd>
            </div>
            <div>
              <dt>Local to start</dt>
              <dd>
                {money(costs.localCapex)}
                <span className="figure-sub">
                  {costs.machines} machine{costs.machines === 1 ? "" : "s"}
                </span>
              </dd>
            </div>
            <div>
              <dt>Local per month</dt>
              <dd>{money(costs.localOpexMonthly)}</dd>
            </div>
            <div>
              <dt>{months} month total</dt>
              <dd className="figure-pair">
                <span>Cloud {money(costs.cloudTotal)}</span>
                <span>Local {money(costs.localTotal)}</span>
              </dd>
            </div>
            <div>
              <dt>Break-even</dt>
              <dd>{costs.breakEvenMonth === null ? "Never" : `Month ${costs.breakEvenMonth}`}</dd>
            </div>
          </dl>

          <h3 className="results-sub">Cumulative cost</h3>
          <ul className="chart-legend" aria-hidden="true">
            <li>
              <span className="swatch swatch--cloud" /> Cloud
            </li>
            <li>
              <span className="swatch swatch--local" /> Local
            </li>
          </ul>
          <CostChart costs={costs} months={months} />
          <details className="table-toggle">
            <summary>View costs as a table</summary>
            <table>
              <caption className="sr-only">Cumulative cost by month</caption>
              <thead>
                <tr>
                  <th scope="col">Month</th>
                  <th scope="col">Cloud</th>
                  <th scope="col">Local</th>
                </tr>
              </thead>
              <tbody>
                {costs.series
                  .filter((p) => p.month % (months > 36 ? 12 : 6) === 0 || p.month === months)
                  .map((p) => (
                    <tr key={p.month}>
                      <th scope="row">{p.month}</th>
                      <td>{money(p.cloud)}</td>
                      <td>{money(p.local)}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>

          <h3 className="results-sub">Memory needed at peak</h3>
          <MemoryBar memory={memory} />
          <p className="memory-note">
            About <strong>{round1(memory.totalGB)} GB</strong> in total.{" "}
            {memory.mode === "single" && `Fits on one machine with ${round1(memory.usablePerMachineGB)} GB usable.`}
            {memory.mode === "replicas" &&
              `The model fits on one machine, but all ${inputs.peakConcurrent} requests don’t. About ${memory.machinesNeeded} machines, each with its own copy, serving about ${memory.requestsPerMachine} requests at once.`}
            {memory.mode === "split" &&
              (Number.isFinite(memory.machinesNeeded)
                ? `The model alone is larger than one machine, so it would be split across about ${memory.machinesNeeded} machines.`
                : "No memory is left after the system reserve. Increase memory per machine.")}
          </p>

          <h3 className="results-sub">Things to weigh</h3>
          <ul className="considerations">
            {rec.considerations.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
