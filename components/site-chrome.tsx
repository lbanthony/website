import { contact } from "@/lib/profile";

type Section = "home" | "lab";

const links = [
  { href: "/#work", label: "Work" },
  { href: "/#teams", label: "Leadership" },
  { href: "/lab", label: "AI Lab", section: "lab" as Section, keep: true },
  { href: "/#about", label: "About" },
];

export function SiteHeader({ current = "home" }: { current?: Section }) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header wrap">
        <a href="/" className="brand" aria-label="Laura Anthony, home">
          <span className="brand-mark" aria-hidden="true" />
          Laura Anthony
        </a>
        <nav aria-label="Main navigation">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              aria-current={link.section && link.section === current ? "page" : undefined}
              className={"keep" in link ? "nav-keep" : undefined}
            >
              {link.label}
            </a>
          ))}
          <a href="/#contact" className="nav-cta">
            Contact
          </a>
        </nav>
      </header>
    </>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer wrap">
      <p>© {new Date().getFullYear()} Laura Anthony · Atlanta, Georgia</p>
      <div>
        <a href={contact.github} target="_blank" rel="noreferrer">
          GitHub
        </a>
        <a href={contact.linkedin} target="_blank" rel="noreferrer">
          LinkedIn
        </a>
        <a href={`mailto:${contact.email}`}>Email</a>
      </div>
      <p className="footer-privacy mono">
        No analytics or ad cookies. Views are my own.
      </p>
    </footer>
  );
}
