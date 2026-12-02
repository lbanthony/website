import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CaseStudyView } from "@/components/case-study";
import { SiteFooter, SiteHeader } from "@/components/site-chrome";
import { loadCaseStudies } from "@/lib/content";

export const dynamicParams = false;

export function generateStaticParams() {
  return loadCaseStudies().map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const study = loadCaseStudies().find((c) => c.slug === slug);
  if (!study) return {};
  return {
    title: `${study.title} · Laura Anthony`,
    description: study.summary,
    alternates: { canonical: `/work/${study.slug}` },
    robots: study.draft ? { index: false, follow: false } : undefined,
  };
}

export default async function CaseStudyRoute({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const study = loadCaseStudies().find((c) => c.slug === slug);
  if (!study) notFound();
  return (
    <>
      <SiteHeader />
      <main id="main">
        <CaseStudyView study={study} />
      </main>
      <SiteFooter />
    </>
  );
}
