import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { CONTENT } from "@/lib/content";
import { Annotation } from "@/components/Annotation";
import { MARKS, type MarkKey } from "@/components/marks";
import { CaseCover } from "@/components/CaseCover";
import { WHAT_WE_CHANGED_ID, caseNumber, type CaseStudy } from "@/lib/case-studies";

// Case-study rendering shared by the home Evidence section (CaseStudyCard) and
// the per-case page at /work/{slug} (CaseStudyFull). PORTFOLIO.md §6 02.

const { microcopy } = CONTENT;

export function CaseMark({ cs }: { cs: CaseStudy }) {
  const Mark = cs.mark ? MARKS[cs.mark as MarkKey] : undefined;
  if (!Mark) return null;
  return <Mark className="h-12 w-12 lg:h-16 lg:w-16 text-ink opacity-70" />;
}

/** Left column of both layouts: mark, "Case NN / Category", title, owned / decision surface. */
function CaseAside({
  cs,
  headingAs: Heading,
  showUrl,
}: {
  cs: CaseStudy;
  headingAs: "h1" | "h3";
  showUrl: boolean;
}) {
  return (
    <aside className="col-span-12 lg:col-span-3 min-w-0 space-y-5 mb-8 lg:mb-0">
      <CaseMark cs={cs} />
      <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        Case {caseNumber(cs)} / {cs.category}
      </div>
      <Heading className="font-display text-6xl md:text-5xl lg:text-6xl xl:text-7xl text-ink break-words hyphens-auto">
        {cs.title}
      </Heading>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
        <dt>{microcopy.role}</dt>
        <dd className="text-ink normal-case tracking-normal break-words min-w-0">{cs.owned}</dd>
        <dt>{microcopy.tech}</dt>
        <dd className="text-ink normal-case tracking-normal break-words min-w-0">
          {cs.decisionSurface.join(", ")}
        </dd>
        {showUrl && "url" in cs && cs.url && (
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
  );
}

/**
 * Dithered cover plate (PORTFOLIO.md §6 02, "Case-study cover"). Two-tone on the
 * home card and the case page alike; hover brings up a faint wash of colour.
 */
function CaseFigure({ cs, revealed }: { cs: CaseStudy; revealed: boolean }) {
  if (!("cover" in cs) || !cs.cover || !(cs.mark in MARKS)) return null;
  return (
    <figure className="min-w-0">
      <CaseCover
        mark={cs.mark as MarkKey}
        cover={cs.cover}
        revealed={revealed}
        className="aspect-[16/9] md:aspect-[12/5] w-full border border-rule"
      />
      <figcaption className="mt-3 flex justify-between gap-6 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
        <span>
          Fig. {caseNumber(cs)} / {cs.title}
        </span>
        {!revealed && <span className="hidden [@media(hover:hover)]:inline">hover for colour</span>}
      </figcaption>
    </figure>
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

/** First sentence of a field, for the home card's snippet. */
function firstSentence(text: string): string {
  const m = text.match(/^.*?[.!?](?=\s|$)/);
  return m ? m[0] : text;
}

/**
 * Short version for the home Evidence section; the full story lives on
 * /work/{slug}. Narrow left column: case number, name, a small sketch of the
 * product, role and stack. Wide right column: the thesis as the headline, a
 * one-sentence snippet of what the product is, and the link to the case.
 */
export function CaseStudyCard({ cs }: { cs: CaseStudy }) {
  const hasCover = "cover" in cs && !!cs.cover && cs.mark in MARKS;
  return (
    <article className="grid grid-cols-12 gap-x-6 border-t border-rule py-14 md:py-20">
      <aside className="col-span-12 lg:col-span-3 min-w-0 space-y-5 mb-8 lg:mb-0">
        <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          Case {caseNumber(cs)} / {cs.category}
        </div>
        <h3 className="font-display text-6xl md:text-5xl lg:text-6xl xl:text-7xl text-ink break-words hyphens-auto">
          {cs.title}
        </h3>
        {hasCover && (
          <figure className="max-w-xs lg:max-w-none">
            <CaseCover
              mark={cs.mark as MarkKey}
              cover={cs.cover}
              variant="sketch"
              className="aspect-[4/3] w-full border border-rule"
            />
            <figcaption className="mt-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
              Fig. {caseNumber(cs)}
              <span className="hidden [@media(hover:hover)]:inline"> / hover for colour</span>
            </figcaption>
          </figure>
        )}
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
          <dt>{microcopy.role}</dt>
          <dd className="text-ink normal-case tracking-normal break-words min-w-0">{cs.owned}</dd>
          <dt>{microcopy.tech}</dt>
          <dd className="text-ink normal-case tracking-normal break-words min-w-0">
            {cs.decisionSurface.join(", ")}
          </dd>
        </dl>
      </aside>
      <div className="col-span-12 lg:col-span-9 min-w-0 space-y-6 lg:pt-8">
        <p className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-ink break-words hyphens-auto text-pretty">
          {cs.thesis}
        </p>
        <p className="max-w-2xl text-[15px] md:text-base leading-relaxed text-ink/80 text-pretty">
          {firstSentence(cs.context)}
        </p>
        <Link
          to="/work/$slug"
          params={{ slug: cs.slug }}
          aria-label={`Read the ${cs.title} case study`}
          className="inline-block font-mono text-[11px] uppercase tracking-widest text-ink border-b border-accent pb-0.5 hover:text-accent transition-colors"
        >
          read the case →
        </Link>
      </div>
    </article>
  );
}

/**
 * Full six-part write-up. Arriving with #what-we-changed in the URL (the
 * Decisions cross-reference, §12) centers and briefly highlights that block.
 */
export function CaseStudyFull({
  cs,
  headingAs = "h1",
}: {
  cs: CaseStudy;
  headingAs?: "h1" | "h3";
}) {
  const hash = useLocation({ select: (l) => l.hash });
  const whatWeChangedRef = useRef<HTMLDivElement | null>(null);
  const [flash, setFlash] = useState(false);

  // Client-only: the hash never reaches SSR, so this must not affect the first render.
  useEffect(() => {
    if (hash !== WHAT_WE_CHANGED_ID) return;
    whatWeChangedRef.current?.scrollIntoView({ block: "center" });
    setFlash(true);
    const t = setTimeout(() => setFlash(false), 1800);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <article className="grid grid-cols-12 gap-x-6 border-t border-rule py-14 md:py-20">
      <CaseAside cs={cs} headingAs={headingAs} showUrl />

      <div className="col-span-12 lg:col-span-9 min-w-0 space-y-10">
        <CaseFigure cs={cs} revealed={false} />
        <p className="font-display text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.05] text-ink break-words hyphens-auto text-pretty">
          {cs.thesis}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8">
          <Field label="Context" body={cs.context} />
          <Field label="The Problem" body={cs.theProblem} />
          <Field label="Why This Was Difficult" body={cs.whyThisWasDifficult} />
          <div
            id={WHAT_WE_CHANGED_ID}
            ref={whatWeChangedRef}
            className={
              "min-w-0 -m-2 p-2 scroll-mt-16 transition-colors duration-500 " +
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
