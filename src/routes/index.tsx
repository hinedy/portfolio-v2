import { Fragment, useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CONTENT } from "@/lib/content";
import { PageShell } from "@/components/PageShell";
import { AsciiPortrait } from "@/components/AsciiPortrait";
import { Annotation } from "@/components/Annotation";
import { MARKS, type MarkKey } from "@/components/marks";

export const Route = createFileRoute("/")({
  component: HomePage,
});

const { hero, position, evidence, decisions, signal, writing, lab, contact, microcopy } = CONTENT;

/* Stable on-page anchors, shared by the sections that own them and the hero
   index that links to them (PORTFOLIO.md §3, §11b). */
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const caseStudyId = (title: string) => `case-${slug(title)}`;
const labItemId = (title: string) => `lab-${slug(title)}`;

/* "2026-01-27" -> "2026.01.27", the format the Writing list uses. */
function formatPostDate(publishedAt: string) {
  const date = new Date(publishedAt);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}.${m}.${d}`;
}

/* Shared page frame — a 12-col grid site with visible outer rules,
   mono-labeled section breaks, no rounded corners, no card chrome. */

function SectionHeader({ label, question }: { label: string; question: string }) {
  return (
    <header className="grid grid-cols-12 gap-x-6 border-t border-rule pt-8 pb-14 md:pt-12 md:pb-20">
      <div className="col-span-12 md:col-span-3 mb-6 md:mb-0">
        <div className="section-label">{label}</div>
      </div>
      <h2 className="col-span-12 md:col-span-9 font-display text-[clamp(2.75rem,7vw,6rem)] text-ink">
        {question}
      </h2>
    </header>
  );
}

function Hero() {
  const [portraitDone, setPortraitDone] = useState(false);
  return (
    <section id="top" className="scroll-mt-12">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12 grid grid-cols-1 gap-y-12 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-x-12 lg:items-start pt-16 pb-20 lg:pt-24 lg:pb-28 [@media(max-height:900px)]:lg:pt-14 [@media(max-height:900px)]:lg:pb-16 [@media(max-height:900px)]:lg:gap-y-8">
        <div className="@container min-w-0 flex flex-col gap-10 [@media(max-height:900px)]:gap-6">
          <div className="section-label">00 / Hero — spec sheet v2</div>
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
        </div>
        <dl className="lg:hidden grid grid-cols-[max-content_max-content] gap-x-6 gap-y-2 border-t border-rule pt-6 font-mono text-[11px] uppercase tracking-wider text-muted-foreground w-fit max-w-full">
          {hero.metadata.map((m) => (
            <Fragment key={m.label}>
              <dt>{m.label}</dt>
              <dd className="text-ink normal-case tracking-normal">{m.value}</dd>
            </Fragment>
          ))}
        </dl>
        <HeroIndex />
      </div>
    </section>
  );
}

/* Hero index (PORTFOLIO.md §11b): a spec-sheet table of contents for the
   three lists further down. Every string comes from CONTENT; the group label
   is the section label and the row number is its prefix ("02" -> "02.1"). */
type IndexRow = { href: string; title: string; tag: string };

const sectionNumber = (sectionLabel: string) => sectionLabel.split(" / ")[0];

const INDEX_GROUPS: { label: string; rows: IndexRow[] }[] = [
  {
    label: evidence.sectionLabel,
    rows: evidence.caseStudies.map((cs) => ({
      href: `#${caseStudyId(cs.title)}`,
      title: cs.title,
      tag: cs.category,
    })),
  },
  {
    label: writing.sectionLabel,
    rows: writing.posts.map((p) => ({
      href: `/blog/${p.slug}`,
      title: p.title,
      tag: formatPostDate(p.publishedAt),
    })),
  },
  {
    label: lab.sectionLabel,
    rows: lab.items.map((item) => ({
      href: `#${labItemId(item.title)}`,
      title: item.title,
      tag: item.meta.find((m) => m.label === "state")?.value ?? "",
    })),
  },
];

function HeroIndex() {
  return (
    <nav
      aria-label={hero.indexLabel}
      className="lg:col-span-2 grid grid-cols-1 gap-y-8 gap-x-8 border-t border-rule pt-6 lg:grid-cols-[minmax(max-content,0.6fr)_minmax(0,1.6fr)_minmax(max-content,0.9fr)] xl:gap-x-10 [@media(max-height:900px)]:lg:pt-4"
    >
      {INDEX_GROUPS.map((group) => {
        const num = sectionNumber(group.label);
        return (
          <div key={group.label} className="min-w-0">
            <div className="section-label mb-2">{group.label}</div>
            <ol>
              {group.rows.map((row, i) => (
                <li key={row.href}>
                  <a
                    href={row.href}
                    className="group flex items-baseline gap-x-3 py-1 text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <span className="shrink-0 font-mono text-[11px] tabular-nums text-muted-foreground">
                      {num}.{i + 1}
                    </span>
                    <span className="min-w-0 text-sm leading-snug transition-colors group-hover:text-accent lg:truncate">
                      {row.title}
                    </span>
                    <span
                      aria-hidden="true"
                      className="min-w-4 flex-1 border-b border-dotted border-muted-foreground/60"
                    />
                    <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-muted-foreground transition-colors group-hover:text-accent">
                      {row.tag}
                    </span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        );
      })}
    </nav>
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

function CaseStudy({
  cs,
  index,
  pulse,
}: {
  cs: (typeof evidence.caseStudies)[number];
  index: number;
  pulse: { title: string; nonce: number } | null;
}) {
  const num = String(index + 1).padStart(2, "0");
  const whatWeChangedRef = useRef<HTMLDivElement | null>(null);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!pulse || pulse.title !== cs.title) return;
    const el = whatWeChangedRef.current;
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1800);
    return () => clearTimeout(t);
  }, [pulse, cs.title]);

  return (
    <article
      id={caseStudyId(cs.title)}
      className="grid grid-cols-12 gap-x-6 border-t border-rule py-14 md:py-20 scroll-mt-12"
    >
      <aside className="col-span-12 lg:col-span-3 min-w-0 space-y-5 mb-8 lg:mb-0">
        {cs.mark && MARKS[cs.mark as MarkKey]
          ? (() => {
              const Mark = MARKS[cs.mark as MarkKey];
              return <Mark className="h-12 w-12 lg:h-16 lg:w-16 text-ink opacity-70" />;
            })()
          : null}
        <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Case {num} / {cs.category}
        </div>
        <h3 className="font-display text-6xl md:text-5xl lg:text-6xl xl:text-7xl text-ink break-words hyphens-auto">
          {cs.title}
        </h3>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          <dt>{microcopy.role}</dt>
          <dd className="text-ink normal-case tracking-normal break-words min-w-0">{cs.owned}</dd>
          <dt>{microcopy.tech}</dt>
          <dd className="text-ink normal-case tracking-normal break-words min-w-0">
            {cs.decisionSurface.join(", ")}
          </dd>
          {"url" in cs && cs.url && (
            <>
              <dt>link</dt>
              <dd className="min-w-0">
                <a
                  href={cs.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-accent hover:underline underline-offset-4 normal-case tracking-normal break-all"
                >
                  {cs.url.replace(/^https?:\/\//, "")}
                </a>
              </dd>
            </>
          )}
        </dl>
      </aside>

      <div className="col-span-12 lg:col-span-9 min-w-0 space-y-10">
        <p className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-ink break-words hyphens-auto text-pretty">
          {cs.thesis}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          <Field label="Context" body={cs.context} />
          <Field label="The Problem" body={cs.theProblem} />
          <Field label="Why This Was Difficult" body={cs.whyThisWasDifficult} />
          <div
            ref={whatWeChangedRef}
            className={
              "min-w-0 -m-2 p-2 transition-colors duration-500 " +
              (flash ? "bg-accent/15 outline outline-2 outline-accent" : "")
            }
          >
            <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
              What We Changed
            </div>
            <div className="space-y-3">
              {(
                (Array.isArray(cs.whatWeChanged)
                  ? cs.whatWeChanged
                  : [cs.whatWeChanged]) as readonly string[]
              ).map((para: string, i: number) => (
                <p
                  key={i}
                  className="text-[15px] md:text-base leading-relaxed text-ink/90 break-words text-pretty max-w-3xl"
                >
                  {para}
                </p>
              ))}
            </div>
          </div>
        </div>

        <div className="border-l-2 border-accent pl-5 py-1">
          <Annotation>{cs.tradeoffs.annotation}</Annotation>
          <p className="mt-3 text-base md:text-lg text-ink/90 max-w-3xl break-words text-pretty">
            {cs.tradeoffs.detail}
          </p>
        </div>

        <Field label="What I'd Do Differently" body={cs.whatIdDoDifferently} />
      </div>
    </article>
  );
}

function Field({ label, body }: { label: string; body: string | readonly string[] }) {
  const paragraphs = Array.isArray(body) ? body : [body];
  return (
    <div className="min-w-0">
      <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground mb-2">
        {label}
      </div>
      <div className="space-y-3">
        {paragraphs.map((para, i) => (
          <p
            key={i}
            className="text-[15px] md:text-base leading-relaxed text-ink/90 break-words text-pretty"
          >
            {para}
          </p>
        ))}
      </div>
    </div>
  );
}

function Evidence({ pulse }: { pulse: { title: string; nonce: number } | null }) {
  return (
    <section id="evidence" className="mx-auto max-w-[1440px] px-6 md:px-10 scroll-mt-12">
      <SectionHeader label={evidence.sectionLabel} question={evidence.question} />
      <div className="pb-20">
        {evidence.caseStudies.map((cs, i) => (
          <CaseStudy key={cs.title} cs={cs} index={i} pulse={pulse} />
        ))}
      </div>
    </section>
  );
}

function Decisions({ onEvidenceRef }: { onEvidenceRef: (title: string) => void }) {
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
          return (
            <li key={p.slug} className="border-b border-rule">
              <a
                href={`/blog/${p.slug}`}
                className="group grid grid-cols-12 gap-x-6 py-8 md:py-10 items-baseline hover:bg-paper transition-colors -mx-6 md:-mx-10 px-6 md:px-10"
              >
                <div className="col-span-3 md:col-span-3 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
                  {formatPostDate(p.publishedAt)}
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
            id={labItemId(item.title)}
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
  const [pulse, setPulse] = useState<{ title: string; nonce: number } | null>(null);
  const handleEvidenceRef = (title: string) => {
    setPulse({ title, nonce: Date.now() });
  };
  return (
    <PageShell>
      <Hero />
      <Position />
      <Evidence pulse={pulse} />
      <Decisions onEvidenceRef={handleEvidenceRef} />
      <Signal />
      <Writing />
      <Lab />
      <Contact />
    </PageShell>
  );
}
