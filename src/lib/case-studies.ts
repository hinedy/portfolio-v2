import { CONTENT } from "./content";

// Lookups over CONTENT.evidence.caseStudies. Each case study has its own page
// at /work/{slug} (PORTFOLIO.md §3, §6). Numbering ("01", "02", …) comes from
// array order so the home card and the case page always agree.

export type CaseStudy = (typeof CONTENT.evidence.caseStudies)[number];
export type CaseSlug = CaseStudy["slug"];

const CASES: readonly CaseStudy[] = CONTENT.evidence.caseStudies;

/** Anchor id of the "What We Changed" block, the target of Decisions cross-refs (§12). */
export const WHAT_WE_CHANGED_ID = "what-we-changed";

export function getCaseStudy(slug: string): CaseStudy | undefined {
  return CASES.find((cs) => cs.slug === slug);
}

/** Decisions rows reference case studies by title; resolve that to a slug. */
export function caseSlugForTitle(title: string): CaseSlug | undefined {
  return CASES.find((cs) => cs.title === title)?.slug;
}

// By slug, not object identity: route loader data is serialized from server to client,
// so the `cs` a page holds is a copy, not the object in CONTENT.
function indexOf(cs: CaseStudy): number {
  return CASES.findIndex((c) => c.slug === cs.slug);
}

export function caseNumber(cs: CaseStudy): string {
  return String(indexOf(cs) + 1).padStart(2, "0");
}

/** The case study after this one, wrapping from the last back to the first. */
export function nextCaseStudy(cs: CaseStudy): CaseStudy {
  return CASES[(indexOf(cs) + 1) % CASES.length]!;
}

export function caseStudyPath(cs: CaseStudy): string {
  return `/work/${cs.slug}`;
}
