import { createFileRoute, notFound, Link } from "@tanstack/react-router";
import { PageShell } from "@/components/PageShell";
import { CaseStudyFull } from "@/components/CaseStudy";
import { CONTENT } from "@/lib/content";
import { caseNumber, caseStudyPath, getCaseStudy, nextCaseStudy } from "@/lib/case-studies";

// One page per case study — PORTFOLIO.md §3, §6 02. Copy comes from
// CONTENT.evidence.caseStudies; nothing here is case-specific.

const { meta, evidence } = CONTENT;

export const Route = createFileRoute("/work/$slug")({
  loader: ({ params }) => {
    const cs = getCaseStudy(params.slug);
    if (!cs) throw notFound();
    return { cs };
  },
  head: ({ loaderData }) => {
    if (!loaderData) {
      return { meta: [{ title: "Not found" }, { name: "robots", content: "noindex" }] };
    }
    const { cs } = loaderData;
    const title = `${cs.title} — ${meta.name}`;
    const url = `${meta.url}${caseStudyPath(cs)}`;
    const image = `${meta.url}/api/og?title=${encodeURIComponent(cs.title)}`;
    return {
      meta: [
        { title },
        { name: "description", content: cs.thesis },
        { property: "og:title", content: title },
        { property: "og:description", content: cs.thesis },
        { property: "og:type", content: "article" },
        { property: "og:image", content: image },
        { name: "twitter:image", content: image },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: cs.thesis },
        { property: "og:site_name", content: meta.name },
        { property: "og:url", content: url },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: `${cs.title}: ${cs.thesis}`,
            description: cs.context,
            url,
            about: cs.title,
            keywords: cs.decisionSurface.join(", "),
            author: { "@type": "Person", name: meta.name, url: meta.url },
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <PageShell>
      <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-24">
        <div className="section-label mb-6">404 / Not found</div>
        <h1 className="font-display text-[clamp(3rem,8vw,7rem)] text-ink">
          No case study at that slug.
        </h1>
        <div className="mt-8">
          <Link
            to="/"
            hash="evidence"
            className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-accent"
          >
            ← all evidence
          </Link>
        </div>
      </div>
    </PageShell>
  ),
  component: CasePage,
});

function CasePage() {
  const { cs } = Route.useLoaderData();
  const next = nextCaseStudy(cs);
  return (
    <PageShell>
      <div className="mx-auto max-w-[1440px] px-6 md:px-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3 pt-12 pb-8 md:pt-16 md:pb-10">
          <div className="section-label">
            {evidence.sectionLabel} — Case {caseNumber(cs)} of{" "}
            {String(evidence.caseStudies.length).padStart(2, "0")}
          </div>
          <Link
            to="/"
            hash="evidence"
            className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
          >
            ← all evidence
          </Link>
        </div>

        {/* key: a param change reuses this route's component; reset the flash state. */}
        <CaseStudyFull key={cs.slug} cs={cs} headingAs="h1" />

        <nav
          aria-label="Case studies"
          className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-4 border-t border-rule py-10"
        >
          <Link
            to="/"
            hash="evidence"
            className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
          >
            ← all evidence
          </Link>
          <Link to="/work/$slug" params={{ slug: next.slug }} className="group text-right">
            <span className="block font-mono text-[11px] uppercase tracking-widest text-muted-foreground group-hover:text-accent transition-colors">
              Next: Case {caseNumber(next)} / {next.category} →
            </span>
            <span className="mt-2 block font-display text-4xl md:text-5xl text-ink group-hover:text-accent transition-colors">
              {next.title}
            </span>
          </Link>
        </nav>
      </div>
    </PageShell>
  );
}
