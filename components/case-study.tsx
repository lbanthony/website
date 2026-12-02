import type { CaseStudyPage, FlowStep } from "@/lib/content";

export function FlowDiagram({ steps, caption, boundary }: { steps: FlowStep[]; caption: string; boundary?: string }) {
  return (
    <figure className="flow">
      <div className={`flow-frame ${boundary ? "has-boundary" : ""}`}>
        {boundary && <p className="flow-boundary mono">{boundary}</p>}
        <ol className="flow-steps" aria-label={caption}>
          {steps.map((step, i) => (
            <li key={step.label} className="flow-step">
              <span className="flow-index mono" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flow-label">{step.label}</span>
              {step.detail && <span className="flow-detail">{step.detail}</span>}
            </li>
          ))}
        </ol>
      </div>
      <figcaption className="flow-caption">{caption}</figcaption>
    </figure>
  );
}

function Section({ id, title, children, open = false }: { id: string; title: string; children: React.ReactNode; open?: boolean }) {
  return (
    <details className="cs-section" id={id} open={open}>
      <summary>
        <h2>{title}</h2>
      </summary>
      <div className="cs-section-body">{children}</div>
    </details>
  );
}

export function CaseStudyView({ study }: { study: CaseStudyPage }) {
  return (
    <article className="cs wrap" aria-labelledby="cs-title">
      {study.draft && (
        <aside className="cs-draft" aria-label="Draft notice">
          <p className="mono">Draft · local preview only · not published</p>
          {study.needsInput && study.needsInput.length > 0 && (
            <>
              <p>Needs your approval or input before publishing:</p>
              <ul>
                {study.needsInput.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </>
          )}
        </aside>
      )}

      <header className="cs-head">
        <p className="mono section-kicker">{study.kicker}</p>
        <h1 id="cs-title">{study.title}</h1>
        <p className="cs-summary">{study.summary}</p>
        <dl className="cs-meta">
          <div>
            <dt className="mono">Status</dt>
            <dd>{study.status}</dd>
          </div>
          {study.timeframe && (
            <div>
              <dt className="mono">Timeframe</dt>
              <dd>{study.timeframe}</dd>
            </div>
          )}
          <div>
            <dt className="mono">For</dt>
            <dd>{study.overview.audience}</dd>
          </div>
        </dl>
      </header>

      <section className="cs-overview" aria-labelledby="cs-overview-title">
        <h2 id="cs-overview-title" className="mono section-kicker">
          Overview
        </h2>
        <dl className="cs-facts">
          <div>
            <dt className="mono">The problem</dt>
            <dd>{study.overview.problem}</dd>
          </div>
          <div>
            <dt className="mono">Objective</dt>
            <dd>{study.overview.objective}</dd>
          </div>
          <div>
            <dt className="mono">Maturity</dt>
            <dd>{study.overview.maturity}</dd>
          </div>
        </dl>
      </section>

      {study.architecture && (
        <section className="cs-architecture" aria-labelledby="cs-arch-title">
          <h2 id="cs-arch-title" className="mono section-kicker">
            Architecture
          </h2>
          <FlowDiagram {...study.architecture} />
        </section>
      )}

      <div className="cs-depth">
        <p className="mono cs-depth-label">Technical depth · expand any section</p>
        <Section id="contribution" title="My contribution" open>
          <ul className="cs-list">
            {study.contribution.mine.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          {study.contribution.team && study.contribution.team.length > 0 && (
            <>
              <p className="cs-team-label mono">Team results</p>
              <ul className="cs-list">
                {study.contribution.team.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
            </>
          )}
        </Section>
        {study.decisions && study.decisions.length > 0 && (
          <Section id="decisions" title="Technical decisions">
            <dl className="cs-decisions">
              {study.decisions.map((d) => (
                <div key={d.title}>
                  <dt>{d.title}</dt>
                  <dd>{d.body}</dd>
                </div>
              ))}
            </dl>
          </Section>
        )}
        {study.validation && (
          <Section id="validation" title="Validation and results">
            <p className="cs-para">{study.validation.method}</p>
            {study.validation.results && (
              <dl className="cs-results">
                {study.validation.results.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd className="cs-result-value">{r.value}</dd>
                    {r.conditions && <dd className="cs-result-conditions">{r.conditions}</dd>}
                  </div>
                ))}
              </dl>
            )}
            {study.validation.limitations && (
              <>
                <p className="cs-team-label mono">Limitations</p>
                <ul className="cs-list">
                  {study.validation.limitations.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
              </>
            )}
          </Section>
        )}
        {study.demonstration && (
          <Section id="demonstration" title="Demonstration">
            <p className="cs-para">{study.demonstration}</p>
          </Section>
        )}
        {study.lessons && study.lessons.length > 0 && (
          <Section id="lessons" title="Lessons learned">
            <ul className="cs-list">
              {study.lessons.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ul>
          </Section>
        )}
      </div>
    </article>
  );
}
