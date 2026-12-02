import Image from "next/image";
import { ArrowDown, ArrowDownRight, ArrowRight, ArrowUpRight } from "lucide-react";
import { CaseVisual } from "@/components/case-visuals";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { Intersection } from "@/components/intersection";
import { ProfileGuide } from "@/components/profile-guide";
import { loadCaseStudies } from "@/lib/content";
import {
  caseStudies,
  contact,
  credentials,
  education,
  experience,
  experiments,
  headline,
  nextFocus,
  teamStats,
  type CaseStudy,
} from "@/lib/profile";

function CaseStudyBlock({
  study,
  index,
  size,
  href,
}: {
  study: CaseStudy;
  index: number;
  size: "feature" | "feature reverse" | "compact";
  href?: string;
}) {
  return (
    <article
      id={study.id}
      className={`case case--${size.replace(" ", " case--")}`}
      aria-labelledby={`${study.id}-title`}
    >
      <header className="case-head">
        <span className="case-index" aria-hidden="true">
          0{index + 1}
        </span>
        <div className="case-meta mono">
          <span>{study.kicker}</span>
          <span className="case-status">
            <span className="status-dot" aria-hidden="true" />
            {study.status}
          </span>
        </div>
      </header>

      <div className="case-body">
        <CaseVisual type={study.visual} />
        <div className="case-copy">
          <h3 id={`${study.id}-title`}>{study.name}</h3>
          <p className="case-thesis">{study.thesis}</p>
          <dl className="case-metrics">
            {study.metrics.map((m) => (
              <div key={m.label}>
                <dt className="metric-label">{m.label}</dt>
                <dd className="metric-value">{m.value}</dd>
              </div>
            ))}
          </dl>
          {study.metricsNote && <p className="metrics-note mono">{study.metricsNote}</p>}
        </div>
      </div>

      <dl className="case-facts">
        <div>
          <dt className="mono">The problem</dt>
          <dd>{study.problem}</dd>
        </div>
        <div>
          <dt className="mono">My role</dt>
          <dd>{study.role}</dd>
        </div>
        <div>
          <dt className="mono">What I did</dt>
          <dd>{study.work}</dd>
        </div>
        <div>
          <dt className="mono">Outcome</dt>
          <dd>{study.outcome}</dd>
        </div>
      </dl>
      <p className="case-tools mono">{study.tools.join("  ·  ")}</p>
      {href && (
        <a className="text-action case-more" href={href}>
          Read the full case study
          <ArrowRight size={15} aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

export default function Home() {
  const pages = new Set(loadCaseStudies().map((c) => c.slug));
  const pageFor = (id: string) => (pages.has(id) ? `/work/${id}` : undefined);
  return (
    <>
      <SiteHeader />

      <main id="main">
        {/* ---------- First screen: the ten second answer ---------- */}
        <section id="home" className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <p className="eyebrow mono">
              {headline.name} · {headline.place}
            </p>
            <h1 id="hero-title">
              AI product <em>and</em> engineering leader.
            </h1>
            <p className="hero-intro">{headline.intro}</p>
            <div className="hero-actions">
              <a className="button button--solid" href="#work">
                Explore my work
                <ArrowDown size={16} aria-hidden="true" />
              </a>
              <a className="button" href="/lab">
                Try the AI Architecture Advisor
                <ArrowRight size={16} aria-hidden="true" />
              </a>
              <a className="text-action" href={`mailto:${contact.email}`}>
                Email me
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            </div>
          </div>
          <figure className="hero-portrait">
            <div className="portrait-frame">
              <Image
                src="/images/laura.jpg"
                alt="Laura Anthony standing in a bright workspace beside a round wooden table."
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 860px) 60vw, 360px"
                className="object-cover"
              />
            </div>
          </figure>

          <ol className="glance" aria-label="Credentials at a glance">
            {credentials.map((item, i) => (
              <li key={item.label} className={item.accent ? "is-accent" : undefined}>
                <a href={item.href}>
                  <span className="glance-label mono">
                    0{i + 1} {item.label}
                  </span>
                  <span className="glance-number">{item.value}</span>
                  <span className="glance-caption">{item.caption}</span>
                  <ArrowDownRight size={16} className="glance-arrow" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ol>
        </section>


        {/* ---------- Selected work ---------- */}
        <section id="work" className="work wrap section-space" aria-labelledby="work-title">
          <div className="section-head">
            <p className="mono section-kicker">Selected work</p>
            <h2 id="work-title">
              Built, led, <em>and</em> shipped.
            </h2>
            <p className="section-lead">
              Three case studies in the same format: the problem, my role, what
              I did, and what changed.
            </p>
          </div>

          <CaseStudyBlock study={caseStudies[0]} index={0} size="feature" href={pageFor(caseStudies[0].id)} />
          <CaseStudyBlock study={caseStudies[1]} index={1} size="feature reverse" href={pageFor(caseStudies[1].id)} />
          <CaseStudyBlock study={caseStudies[2]} index={2} size="compact" href={pageFor(caseStudies[2].id)} />

          <div className="more-work">
            <div className="more-head">
              <h3 className="more-title">
                Experiments in applied <em>AI.</em>
              </h3>
              <p>
                Research, prototypes, and working tools I build on my own time,
                each labeled with how far along it is.
              </p>
            </div>
            {experiments.map((project) => (
              <details className="project-row" key={project.id} id={project.id}>
                <summary>
                  <span className="project-category mono">{project.status}</span>
                  <span className="project-name">{project.name}</span>
                  <span className="project-summary">{project.summary}</span>
                  <span className="project-open" aria-hidden="true" />
                </summary>
                <div className="project-expanded">
                  <p>{project.description}</p>
                  <p className="mono">
                    {project.category} · {project.tools.join(" · ")}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </section>

        {/* ---------- AI Lab teaser ---------- */}
        <section className="lab-teaser" aria-labelledby="lab-teaser-title">
          <div className="wrap lab-teaser-inner">
            <div>
              <p className="mono section-kicker">AI Lab</p>
              <h2 id="lab-teaser-title">
                Should this AI run <em>locally,</em> in the cloud, or both?
              </h2>
            </div>
            <div className="lab-teaser-copy">
              <p>
                The AI Architecture Advisor is a working tool I built. Describe a
                workload and it estimates memory, compares cloud and local costs
                over time, and explains the tradeoffs, with every formula shown.
              </p>
              <a className="button button--solid" href="/lab">
                Open the Advisor
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>

        {/* ---------- The intersection ---------- */}
        <section className="overlap" aria-labelledby="overlap-title">
          <div className="wrap section-space overlap-inner">
            <div className="section-head section-head--tight">
              <p className="mono section-kicker">Where I bring the most value</p>
              <h2 id="overlap-title">
                My work lives where three disciplines meet.
              </h2>
            </div>
            <Intersection />
          </div>
        </section>

        {/* ---------- Experience ---------- */}
        <section
          id="experience"
          className="experience wrap section-space"
          aria-labelledby="experience-title"
        >
          <div className="section-head">
            <p className="mono section-kicker">Experience</p>
            <h2 id="experience-title">A career built around people and technology.</h2>
          </div>
          <ol className="experience-list">
            {experience.map((job) => (
              <li key={job.org}>
                <div className="exp-org">
                  <h3>{job.org}</h3>
                  <p className="mono">{job.years}</p>
                </div>
                <div className="exp-role">
                  <p>{job.role}</p>
                  <p className="mono">{job.scope}</p>
                </div>
                <p className="exp-highlights">{job.highlights}</p>
              </li>
            ))}
          </ol>
          <ul className="education mono" aria-label="Education">
            {education.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>

        {/* ---------- Building teams ---------- */}
        <section id="teams" className="teams" aria-labelledby="teams-title">
          <div className="wrap teams-inner">
            <div className="teams-head">
              <p className="mono section-kicker">People leadership</p>
              <h2 id="teams-title">
                Building teams, <em>not just</em> technology.
              </h2>
              <p className="teams-lead">
                Before Apple, I managed people and owned the business directly:
                an engineering team at The Westminster Schools and a consultancy
                I co-founded.
              </p>
            </div>
            <dl className="team-stats">
              {teamStats.map((stat) => (
                <div key={stat.label} className={stat.accent ? "is-accent" : undefined}>
                  <dt>
                    <span className="team-label">{stat.label}</span>
                    <span className="team-org mono">{stat.org}</span>
                  </dt>
                  <dd className="team-value">{stat.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        {/* ---------- Approach ---------- */}
        <section id="approach" className="approach" aria-labelledby="approach-title">
          <div className="wrap section-space">
            <blockquote className="pull-quote">
              <p>
                Decide where data lives and who controls it <em>before</em>{" "}
                choosing a model.
              </p>
            </blockquote>
            <h2 id="approach-title" className="mono section-kicker">
              How I lead
            </h2>
            <ol className="principles">
              <li>
                <h3>Start with the customer’s problem.</h3>
                <p>
                  Discovery comes first. The architecture follows what people
                  actually need, not the other way around.
                </p>
              </li>
              <li>
                <h3>Prove it with a working build.</h3>
                <p>
                  I prototype early so decisions rest on something real. If a
                  model claims to write better code, I check whether it compiles.
                </p>
              </li>
              <li>
                <h3>Grow the people around me.</h3>
                <p>
                  At LaunchFrame I moved five specialists into engineering
                  roles. Today I co-chair a mentorship program for Mac admins.
                </p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---------- What's next ---------- */}
        <section id="next" className="next wrap" aria-labelledby="next-title">
          <div className="next-head">
            <p className="mono section-kicker">Looking ahead</p>
            <h2 id="next-title">What I’m thinking about next.</h2>
            <p className="next-lead">{nextFocus.lead}</p>
          </div>
          <ol className="next-list">
            {nextFocus.areas.map((area) => (
              <li key={area}>{area}</li>
            ))}
          </ol>
        </section>

        {/* ---------- About ---------- */}
        <section id="about" className="about wrap section-space" aria-labelledby="about-title">
          <figure className="about-photo">
            <Image
              src="/images/laura-at-apple-park.jpg"
              alt="Laura Anthony looking back over her shoulder outside a curved glass building."
              fill
              sizes="(max-width: 860px) calc(100vw - 40px), 520px"
              className="object-cover"
            />
          </figure>
          <div className="about-copy">
            <p className="mono section-kicker">About</p>
            <h2 id="about-title">From the classroom to engineering leadership.</h2>
            <p>
              I started in schools as a Director of Technology, moved into
              engineering management, and co-founded a company along the way.
              Today I work at Apple.
            </p>
            <p>
              Across all of it, the job has been the same: understand what people
              need, then lead the team and build the technology that gets them
              there.
            </p>

            <div className="guide-wrap">
              <p className="mono guide-kicker">Try something I built</p>
              <ProfileGuide aiAvailable={Boolean(process.env.ANTHROPIC_API_KEY)} />
            </div>
          </div>
        </section>

        {/* ---------- Contact ---------- */}
        <section id="contact" className="contact" aria-labelledby="contact-title">
          <div className="wrap contact-inner">
            <p className="mono section-kicker">Contact</p>
            <h2 id="contact-title">Let’s talk.</h2>
            <p className="contact-lead">
              Have a role, a project, or a question? I’d like to hear it.
            </p>
            <ul className="contact-links">
              <li>
                <a href={`mailto:${contact.email}`}>
                  <span className="mono">Email</span>
                  <span className="contact-value">{contact.email}</span>
                  <ArrowRight size={22} aria-hidden="true" />
                </a>
              </li>
              <li>
                <a href={contact.linkedin} target="_blank" rel="noreferrer">
                  <span className="mono">LinkedIn</span>
                  <span className="contact-value">in/lbanthony91</span>
                  <ArrowUpRight size={22} aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
