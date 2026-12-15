import { CONTENT } from "./content";
import { caseSlugForTitle } from "./case-studies";

// Resolves the "related" block that closes each post (PORTFOLIO.md §6, 05 / WRITING).
// The relation itself is data on CONTENT.writing.posts; this only turns refs into links.

type Kind = "case" | "lab";

export interface PostLinks {
  /** A case study links to its own page (`slug`, `/work/{slug}`); a Lab item to its
      row on the home page (`anchor`, `/#lab-…`). `href` is the target as a URL. */
  related:
    | { kind: "case"; title: string; slug: string; href: string; why: string }
    | { kind: "lab"; title: string; anchor: string; href: string; why: string }
    | null;
  next: { slug: string; title: string; publishedAt: string } | null;
}

/** Stable anchor id for an item on the home page, e.g. "lab-image-wave-reveal". */
export function itemAnchorId(kind: Kind, title: string): string {
  return `${kind}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

export function getPostLinks(slug: string): PostLinks {
  const posts = CONTENT.writing.posts;
  const post = posts.find((p) => p.slug === slug);
  if (!post) return { related: null, next: null };

  const { kind, ref, why } = post.related;
  const titles: readonly string[] =
    kind === "case"
      ? CONTENT.evidence.caseStudies.map((c) => c.title)
      : CONTENT.lab.items.map((i) => i.title);
  // A stale ref is a content bug; fail loudly instead of linking nowhere.
  if (!titles.includes(ref)) {
    throw new Error(`writing.posts["${slug}"].related.ref "${ref}" matches no ${kind} title.`);
  }


  // Next post cycles in publish order (oldest → newest, newest wraps to oldest).
  const ordered = [...posts].sort((a, b) => (a.publishedAt < b.publishedAt ? -1 : 1));
  const next = ordered.length > 1 ? ordered[(ordered.indexOf(post) + 1) % ordered.length] : null;

  let related: PostLinks["related"];
  if (kind === "case") {
    const slug = caseSlugForTitle(ref)!; // the title check above guarantees a match
    related = { kind, title: ref, slug, href: `/work/${slug}`, why };
  } else {
    const anchor = itemAnchorId(kind, ref);
    related = { kind, title: ref, anchor, href: `/#${anchor}`, why };
  }

  return {
    related,
    next: next ? { slug: next.slug, title: next.title, publishedAt: next.publishedAt } : null,
  };
}
