import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { Advisor } from "@/components/advisor";
import { PerformanceLab } from "@/components/performance-lab";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { loadBenchmarks, showDrafts } from "@/lib/content";

export const metadata: Metadata = {
  title: "AI Architecture Advisor · Laura Anthony",
  description:
    "An interactive tool by Laura Anthony that estimates memory, compares cloud and local AI costs over time, and explains the tradeoffs, with every formula documented.",
  alternates: { canonical: "/lab" },
  openGraph: {
    title: "AI Architecture Advisor · Laura Anthony",
    description: "Should this AI run locally, in the cloud, or both? Estimate memory, costs, and break-even for an AI workload.",
    url: "/lab",
    images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: "Laura Anthony, AI product and engineering leader." }],
  },
};

export default function LabPage() {
  // Only verified results are published. Draft builds also show unverified ones.
  const benchmarks = loadBenchmarks();
  return (
    <>
      <SiteHeader current="lab" />
      <main id="main">
        <section className="lab-hero wrap" aria-labelledby="lab-title">
          <p className="mono section-kicker">AI Lab · Interactive tool</p>
          <h1 id="lab-title">
            AI Architecture <em>Advisor.</em>
          </h1>
          <p className="lab-intro">
            Should an AI assistant run on your own hardware, in the cloud, or both? Describe a workload
            and this tool estimates how much memory it needs, compares costs over time, and lays out
            the tradeoffs. Every number comes from the formulas below.
          </p>
          <p className="lab-disclaimer">
            Planning estimates, not quotes or guarantees. The scenarios and prices are fictional
            examples. Real capacity depends on your model, runtime, and measured benchmarks.
          </p>
          <a className="text-action lab-case-link" href="/work/ai-architecture-advisor">
            How I built it, and the decisions behind it
            <ArrowRight size={15} aria-hidden="true" />
          </a>
        </section>

        <section className="wrap lab-tool" aria-label="Advisor">
          <Advisor />
        </section>

        {benchmarks.length > 0 && (
          <section className="wrap lab-perf" aria-labelledby="perf-title">
            <div className="method-head">
              <p className="mono section-kicker">{showDrafts ? "Performance Lab · draft" : "Performance Lab"}</p>
              <h2 id="perf-title">Measured optimizations.</h2>
              <p>
                Before and after results from my own inference experiments. Each one is a separate
                experiment under its own conditions, not a controlled comparison across models.
              </p>
            </div>
            <div className="method-body">
              <PerformanceLab benchmarks={benchmarks} />
            </div>
          </section>
        )}

        <section className="wrap lab-method" aria-labelledby="method-title">
          <div className="method-head">
            <p className="mono section-kicker">How it works</p>
            <h2 id="method-title">Methodology and limits.</h2>
            <p>
              The calculations are plain, deterministic formulas with no AI involved, and they’re
              covered by automated tests. Expand any section for the details.
            </p>
          </div>
          <div className="method-body">
            <details className="method" open>
              <summary>Memory</summary>
              <ul>
                <li>
                  <strong>Model weights</strong> = parameters × effective bits per weight ÷ 8. Effective
                  bits include the scales stored with quantized weights: 4.5 for 4-bit, 8.5 for 8-bit, 16 for
                  unquantized.
                </li>
                <li>
                  <strong>Context cache</strong> = 2 (keys and values) × layers × key/value heads × head size ×
                  bytes per value × context length × requests at the busiest moment. This assumes every busy
                  request fills its whole context, so it’s a worst case.
                </li>
                <li>
                  <strong>Runtime overhead</strong> = a percentage of weights plus cache, for working buffers and
                  fragmentation.
                </li>
                <li>
                  <strong>Usable memory</strong> per machine = memory minus what you reserve for the system.
                </li>
                <li>
                  If everything fits on one machine, one is enough. If the model fits but the context for every
                  request doesn’t, each machine runs <strong>its own copy</strong> of the model and takes a share of the
                  requests. Only when the model itself is too large is it <strong>split</strong> across machines.
                </li>
              </ul>
            </details>
            <details className="method">
              <summary>Costs and break-even</summary>
              <ul>
                <li>
                  <strong>Monthly tokens</strong> = people × active share × requests per person × working days ×
                  tokens per request, counted separately for input and output.
                </li>
                <li>
                  <strong>Cloud per month</strong> = input tokens × input price + output tokens × output price, per
                  million tokens.
                </li>
                <li>
                  <strong>Local to start</strong> = machines × cost per machine.{" "}
                  <strong>Local per month</strong> = electricity (machines × watts × hours × price per kilowatt hour)
                  + maintenance (a yearly share of hardware cost, spread by month) + operations.
                </li>
                <li>
                  <strong>Break-even</strong> = the first month where local’s starting cost has been recovered by
                  lower monthly costs. If local costs more to run each month than cloud, it never breaks even.
                </li>
              </ul>
            </details>
            <details className="method">
              <summary>How the suggestion is chosen</summary>
              <ul>
                <li>“Must stay on premises” rules out cloud and hybrid entirely.</li>
                <li>
                  “Sensitive” prefers local hardware when it fits and costs less over the period, and otherwise
                  suggests hybrid: sensitive requests stay local, the rest go to a provider that meets your
                  requirements.
                </li>
                <li>“Standard” picks whichever costs less over the evaluation period.</li>
                <li>
                  At the busiest moment, the system has to produce about requests × answer speed tokens per second.
                  The tool reports that figure but doesn’t claim any hardware can reach it. Benchmark first.
                </li>
              </ul>
            </details>
            <details className="method">
              <summary>Limitations</summary>
              <ul>
                <li>Prices, hardware costs, and power figures are examples. Enter your own current numbers.</li>
                <li>
                  Model shapes are typical of open-weight models with grouped-query attention. Your model may differ.
                </li>
                <li>
                  The tool doesn’t estimate speed, and it doesn’t judge answer quality. A smaller or more compressed
                  model is cheaper but may not be good enough for your tasks.
                </li>
                <li>
                  Several machines don’t behave like one machine with combined memory. Splitting a model adds
                  network traffic on every token.
                </li>
                <li>
                  It leaves out redundancy, failover, networking hardware, software licensing, and data
                  preparation, which all add cost.
                </li>
                <li>Local isn’t always cheaper, faster, or better. Busy, steady workloads favor it; light or bursty ones usually don’t.</li>
              </ul>
            </details>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
