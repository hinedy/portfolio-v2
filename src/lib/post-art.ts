// Paths for the per-post art baked by scripts/generate-post-art.mjs.
// Re-run that script after adding or retitling a post.

const SITE = "https://hinedy.vercel.app";

/** Portrait crop shared by the post plate and the share card's art panel. */
export const POST_ART_ASPECT = "456 / 630";

/** Full-colour source, dithered on the client by <DitherReveal>. */
export function postArtSrc(slug: string) {
  return `/post-art/${slug}.png`;
}

/** 1200x630 two-tone share card (og:image / twitter:image). */
export function postOgImage(slug: string) {
  return `${SITE}/og/${slug}.png`;
}
