import { Fragment, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { CONTENT } from "@/lib/content";
import { PageShell } from "@/components/PageShell";
import { AsciiPortrait } from "@/components/AsciiPortrait";
import { HeroPlate } from "@/components/HeroPlate";
import { Annotation } from "@/components/Annotation";
import { CaseStudyCard } from "@/components/CaseStudy";
import { WHAT_WE_CHANGED_ID, caseSlugForTitle, caseStudyPath } from "@/lib/case-studies";
import { SectionRail, type RailSection } from "@/components/SectionRail";
import { itemAnchorId } from "@/lib/related";

export const Route = createFileRoute("/")({
  component: HomePage,
});

const { hero, position, evidence, decisions, signal, writing, lab, contact } = CONTENT;

/* Section rail entries: ids are the section anchors below, labels come from
   CONTENT (PORTFOLIO.md §3). */
const RAIL_SECTIONS: readonly RailSection[] = [
  { id: "top", label: hero.sectionLabel },
  { id: "position", label: position.sectionLabel },
  { id: "evidence", label: evidence.sectionLabel },
  { id: "decisions", label: decisions.sectionLabel },
  { id: "signal", label: signal.sectionLabel },
  { id: "writing", label: writing.sectionLabel },
  { id: "lab", label: lab.sectionLabel },
  { id: "contact", label: contact.sectionLabel },
];

/* Shared page frame — a 12-col grid site with visible outer rules,
   mono-labeled section breaks, no rounded corners, no card chrome. */

function SectionHeader({ label, question }: { label: string; question: string }) {
  return (
    <header className="grid grid-cols-12 gap-x-6 border-t border-rule pt-8 pb-14 md:pt-12 md:pb-20">
      <div className="col-span-12 md:col-span-3 mb-6 md:mb-0">
        <div className="section-label section-grain">{label}</div>
      </div>
      <h2 className="col-span-12 md:col-span-9 font-display text-[clamp(2.75rem,7vw,6rem)] text-ink">
        {question}
      </h2>
    </header>
  );
}

/* Hero index (PORTFOLIO.md §11b): a slim line of links under the hero plate,
   one row per group. Built entirely from the sections below, so it never
   drifts from them. Case studies go to their own pages, Writing to the
   newest post, Lab items to their rows on this page. */
const groupName = (sectionLabel: string) => sectionLabel.replace(/^\d+\s*\/\s*/, "");

function HeroIndex() {
  const latest = [...writing.posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0];
  const rows: { group: string; links: { label: string; href: string }[] }[] = [
    {
      group: groupName(evidence.sectionLabel),
      links: evidence.caseStudies.map((cs) => ({ label: cs.title, href: caseStudyPath(cs) })),
    },
    {
      group: groupName(writing.sectionLabel),
      links: latest ? [{ label: latest.title, href: `/blog/${latest.slug}` }] : [],
    },
    {
      group: groupName(lab.sectionLabel),
      links: lab.items.map((item) => ({ label: item.title, href: `#${itemAnchorId("lab", item.title)}` })),
    },
  ];
  return (
    <nav
      aria-label={hero.indexLabel}
      className="mt-4 border-t border-rule pt-3 grid grid-cols-[max-content_minmax(0,1fr)] gap-x-4 gap-y-1.5 font-mono text-[11px] uppercase tracking-wider"
    >
      {rows.map((row) => (
        <Fragment key={row.group}>
          <span className="text-muted-foreground">{row.group}</span>
          <ul className="flex min-w-0 flex-wrap gap-x-3 gap-y-1 normal-case tracking-normal">
            {row.links.map((l) => (
              <li key={l.href} className="min-w-0 max-w-full truncate">
                <a href={l.href} className="text-ink underline decoration-rule underline-offset-4 hover:text-accent hover:decoration-accent transition-colors">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </Fragment>
      ))}
    </nav>
  );
}

function Hero() {
  const [portraitDone, setPortraitDone] = useState(false);
  return (
    <section id="top" className="scroll-mt-12">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12 grid grid-cols-1 gap-y-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-12 lg:items-start pt-16 pb-20 lg:pt-24 lg:pb-28 [@media(max-height:900px)]:lg:pt-14 [@media(max-height:900px)]:lg:pb-16">
        <div className="@container min-w-0 flex flex-col gap-10 [@media(max-height:900px)]:gap-6">
          <div className="section-label section-grain">{hero.sectionLabel} — spec sheet v2</div>
          <h1 className="font-display leading-[0.95] text-ink text-[clamp(3.5rem,12cqi,10rem)]">
            {hero.headline}
          </h1>
          <p className="max-w-xl text-lg md:text-xl leading-snug text-ink/85 self-start">
            {hero.sub}
          </p>
          <dl className="hidden lg:grid grid-cols-[max-content_max-content] gap-x-6 gap-y-2 border-t border-rule pt-6 font-mono text-[11px] uppercase tracking-wider text-muted-foreground w-fit max-w-full">
            {hero.metadata.map((m) => (
              <Fragment key={m.label}>
                <dt>{m.label}</dt>
                <dd className="text-ink normal-case tracking-normal">{m.value}</dd>
              </Fragment>
            ))}
          </dl>
        </div>

        {/* Portrait as specimen plate: aligned near the headline baseline,
            sized to hold the fold at laptop widths without dead space. */}
        <div className="flex flex-col w-full lg:w-[clamp(380px,34vw,560px)] lg:mt-14 [@media(max-height:900px)]:lg:mt-6">
          <div className="ascii-frame relative w-full overflow-hidden border border-rule bg-paper p-2 max-h-[50svh] lg:max-h-none flex justify-center">
            <AsciiPortrait onDone={() => setPortraitDone(true)} />
            {/* Overlay: annotation sits on the portrait's lower-left negative
                space (below shoulders) with a paper chip for legibility. */}
            <div
              className={`absolute left-3 bottom-3 pointer-events-none ${portraitDone ? "animate-fade-in" : "opacity-0"}`}
              aria-live="polite"
            >
              <div className="bg-paper px-2 leading-none pb-1">
                <Annotation>{hero.portraitAnnotation}</Annotation>
              </div>
            </div>
          </div>
          {/* Companion plate: Fig. 02, a dithered strip under the portrait.
              Still until hover; the cursor brings a faint wash of colour (§11). */}
          <HeroPlate caption={hero.plateCaption} className="mt-3" />
          <HeroIndex />
        </div>
        <dl className="lg:hidden grid grid-cols-[max-content_max-content] gap-x-6 gap-y-2 border-t border-rule pt-6 font-mono text-[11px] uppercase tracking-wider text-muted-foreground w-fit max-w-full">
          {hero.metadata.map((m) => (
            <Fragment key={m.label}>
              <dt>{m.label}</dt>
              <dd className="text-ink normal-case tracking-normal">{m.value}</dd>
            </Fragment>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Position() {
  return (
    <section id="position" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={position.sectionLabel} question={position.question} />
      <div className="grid grid-cols-12 gap-x-6 pb-24 md:pb-32">
        <div className="col-span-12 md:col-span-3 mb-6 md:mb-0">
          <Annotation>{position.annotation}</Annotation>
        </div>
        <div className="col-span-12 md:col-span-9 space-y-6">
          {position.body.map((p, i) => (
            <p
              key={i}
              className={
                i === 0
                  ? "font-display text-[clamp(1.75rem,3.6vw,3rem)] leading-[1.05] text-ink text-pretty"
                  : "text-lg md:text-xl leading-relaxed text-ink/85 max-w-3xl text-pretty"
              }
            >
              {p}
            </p>
          ))}
        </div>
      </div>
    </section>
  );
}

function Evidence() {
  return (
    <section id="evidence" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={evidence.sectionLabel} question={evidence.question} />
      <div className="pb-20">
        {evidence.caseStudies.map((cs) => (
          <CaseStudyCard key={cs.slug} cs={cs} />
        ))}
      </div>
    </section>
  );
}

function Decisions() {
  const navigate = useNavigate();
  // §12: a row with evidence opens its first referenced case study at "What We Changed",
  // which highlights on arrival (CaseStudyFull).
  const onEvidenceRef = (title: string) => {
    const slug = caseSlugForTitle(title);
    if (!slug) return;
    void navigate({
      to: "/work/$slug",
      params: { slug },
      hash: WHAT_WE_CHANGED_ID,
      hashScrollIntoView: { block: "center" },
    });
  };
  return (
    <section id="decisions" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={decisions.sectionLabel} question={decisions.question} />
      <div className="grid grid-cols-12 gap-x-6 pb-10 md:pb-14">
        <div className="col-span-12 md:col-span-3 mb-4 md:mb-0">
          <Annotation>epigraph</Annotation>
        </div>
        <p className="col-span-12 md:col-span-9 font-display text-[clamp(1.75rem,4vw,3.5rem)] leading-[1.05] text-ink max-w-4xl text-pretty">
          {decisions.epigraph}
        </p>
      </div>
      <div role="table" className="border-t border-rule pb-24 md:pb-32">
        <div role="row" className="hidden md:grid grid-cols-12 gap-x-6 border-b border-rule py-3">
          <div
            role="columnheader"
            className="col-span-3 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
          >
            Category
          </div>
          <div
            role="columnheader"
            className="col-span-6 font-mono text-[10px] uppercase tracking-widest text-muted-foreground"
          >
            Statement
          </div>
          <div role="columnheader" className="col-span-3" />
        </div>
        {decisions.items.map((d) => {
          const hasRef = d.evidenceRefs.length > 0;
          const w = d.weight ?? 3;
          // Continuous weight scaling: 0-5 maps to font-weight 400-700 and a subtle size bump.
          const statementStyle = {
            fontWeight: Math.round(400 + (w / 5) * 300),
            fontSize: `${1.0625 + (w / 5) * 0.375}rem`,
            lineHeight: 1.25,
          } as const;
          const note = (d as { note?: string }).note;
          const commonCells = (
            <>
              <div
                role="cell"
                className="col-span-12 md:col-span-3 font-mono text-[13px] uppercase tracking-wider text-ink mb-2 md:mb-0"
              >
                {d.category}
              </div>
              <div role="cell" className="col-span-12 md:col-span-6 min-w-0">
                <div className="text-ink" style={statementStyle}>
                  {d.statement}
                </div>
                <p className="mt-2 text-sm md:text-base leading-relaxed text-ink/75 max-w-2xl text-pretty">
                  {d.explanation}
                </p>
                {note && (
                  <p className="mt-2 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                    {note}
                  </p>
                )}
              </div>
              <div
                role="cell"
                className="hidden md:flex col-span-3 items-start justify-end pt-1 min-h-[1.2em]"
              >
                {hasRef && (
                  <span className="opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
                    <Annotation>{`// evidence: ${d.evidenceRefs.join(", ")}`}</Annotation>
                  </span>
                )}
              </div>
            </>
          );
          if (hasRef) {
            const ref = d.evidenceRefs[0]!;
            return (
              <div
                key={d.category}
                role="row"
                tabIndex={0}
                onClick={() => onEvidenceRef(ref)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onEvidenceRef(ref);
                  }
                }}
                className="group grid grid-cols-12 gap-x-6 border-b border-rule py-6 md:py-7 items-baseline md:items-start w-full text-left -mx-6 md:-mx-10 px-6 md:px-10 hover:bg-paper focus-visible:bg-paper focus:outline-none transition-colors cursor-pointer"
              >
                {commonCells}
              </div>
            );
          }
          return (
            <div
              key={d.category}
              role="row"
              className="grid grid-cols-12 gap-x-6 border-b border-rule py-6 md:py-7 items-baseline md:items-start"
            >
              {commonCells}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Signal() {
  return (
    <section id="signal" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={signal.sectionLabel} question={signal.question} />
      <div className="grid grid-cols-12 gap-x-6 pb-24 md:pb-32">
        {signal.quotes.map((q, i) => (
          <figure key={q.name} className="col-span-12 border-t border-rule pt-8 pb-10">
            <div className="grid grid-cols-12 gap-x-6">
              <div className="col-span-12 md:col-span-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-3 md:mb-0">
                Quote {String(i + 1).padStart(2, "0")}
              </div>
              <div className="col-span-12 md:col-span-8">
                <blockquote className="font-sans text-base md:text-lg leading-relaxed text-ink/90 text-pretty">
                  &ldquo;{q.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-5">
                  <div className="text-ink font-medium">{q.name}</div>
                  <div className="mt-1">
                    <Annotation>{q.provenance}</Annotation>
                  </div>
                </figcaption>
              </div>
            </div>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Writing() {
  return (
    <section id="writing" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={writing.sectionLabel} question={writing.question} />
      <ul className="border-t border-rule pb-24 md:pb-32">
        {writing.posts.map((p) => {
          const date = new Date(p.publishedAt);
          const y = date.getUTCFullYear();
          const m = String(date.getUTCMonth() + 1).padStart(2, "0");
          const d = String(date.getUTCDate()).padStart(2, "0");
          return (
            <li key={p.slug} className="border-b border-rule">
              <a
                href={`/blog/${p.slug}`}
                className="group grid grid-cols-12 gap-x-6 py-8 md:py-10 items-baseline hover:bg-paper transition-colors -mx-6 md:-mx-10 px-6 md:px-10"
              >
                <div className="col-span-3 md:col-span-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                  {y}.{m}.{d}
                </div>
                <div className="col-span-9 md:col-span-7">
                  <h3 className="font-display text-2xl md:text-4xl text-ink group-hover:text-accent transition-colors leading-[1.05]">
                    {p.title}
                  </h3>
                  <div className="mt-3 text-sm md:text-base text-ink/75 max-w-2xl">{p.summary}</div>
                </div>
                <div className="hidden md:block col-span-2 text-right font-mono text-[11px] uppercase tracking-widest text-muted-foreground group-hover:text-accent transition-colors">
                  read →
                </div>
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Lab() {
  return (
    <section id="lab" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={lab.sectionLabel} question={lab.question} />
      <ul className="border-t border-rule pb-24 md:pb-32">
        {lab.items.map((item) => (
          <li
            key={item.title}
            id={itemAnchorId("lab", item.title)}
            className="grid grid-cols-12 gap-x-6 border-b border-rule py-8 md:py-10 items-baseline scroll-mt-12"
          >
            <div className="col-span-12 md:col-span-3 mb-3 md:mb-0">
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                {item.meta.map((m) => (
                  <Fragment key={m.label}>
                    <dt>{m.label}</dt>
                    <dd className="text-ink normal-case tracking-normal">{m.value}</dd>
                  </Fragment>
                ))}
              </dl>
            </div>
            <div className="col-span-12 md:col-span-9 min-w-0">
              <h3 className="font-display text-3xl md:text-5xl text-ink leading-[1.05] break-words">
                {item.title}
              </h3>
              <p className="mt-4 text-base md:text-lg leading-relaxed text-ink/85 max-w-3xl break-words text-pretty">
                {item.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px] uppercase tracking-widest">
                <a
                  href={item.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-ink hover:text-accent transition-colors underline-offset-4 hover:underline"
                >
                  GitHub ↗
                </a>
                {"npmUrl" in item && item.npmUrl && (
                  <a
                    href={item.npmUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink hover:text-accent transition-colors underline-offset-4 hover:underline"
                  >
                    npm ↗
                  </a>
                )}
                {"demoUrl" in item && item.demoUrl && (
                  <a
                    href={item.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink hover:text-accent transition-colors underline-offset-4 hover:underline"
                  >
                    Demo ↗
                  </a>
                )}
                {"showcaseUrl" in item && item.showcaseUrl && (
                  <a
                    href={item.showcaseUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink hover:text-accent transition-colors underline-offset-4 hover:underline"
                  >
                    {("showcaseLabel" in item && item.showcaseLabel) || "21st.dev"} ↗
                  </a>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={contact.sectionLabel} question={contact.question} />
      <div className="grid grid-cols-12 gap-x-6 pb-24 md:pb-32">
        <div className="col-span-12 md:col-span-8">
          <p className="font-display text-[clamp(2.25rem,5vw,4.5rem)] leading-[1] text-ink text-pretty">
            {contact.line}
          </p>
          <a
            href={`mailto:${contact.email}`}
            className="mt-10 inline-block font-mono text-lg md:text-2xl text-ink border-b-2 border-accent hover:text-accent transition-colors"
          >
            {contact.email}
          </a>
        </div>
        <div className="col-span-12 md:col-span-4 mt-12 md:mt-0 space-y-6">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
              Direct
            </div>
            <a
              href={`tel:${contact.tel}`}
              className="text-ink hover:text-accent transition-colors underline-offset-2 hover:underline font-mono"
            >
              {contact.tel}
            </a>
          </div>
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
              Elsewhere
            </div>
            <ul className="space-y-1">
              {Object.entries(contact.social).map(([k, v]) => (
                <li
                  key={k}
                  className="flex flex-col lg:flex-row lg:items-baseline gap-0.5 lg:gap-3"
                >
                  <span className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground lg:w-16">
                    {k}
                  </span>
                  <a
                    href={v}
                    target="_blank"
                    rel="noreferrer"
                    className="text-ink hover:text-accent transition-colors underline-offset-4 hover:underline"
                  >
                    {v.replace(/^https?:\/\/(www\.)?/, "")}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function HomePage() {
  return (
    <PageShell railRoom>
      <SectionRail sections={RAIL_SECTIONS} />
      <Hero />
      <Position />
      <Evidence />
      <Decisions />
      <Signal />
      <Writing />
      <Lab />
      <Contact />
    </PageShell>
  );
}
