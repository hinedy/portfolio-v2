import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CONTENT } from "@/lib/content";
import { BlogShell } from "@/components/BlogShell";
import { BlogIndexSkeleton } from "@/components/skeletons";
import { PostArt } from "@/components/PostArt";
import { listPosts, diffAgainstContentPosts, type PostMeta } from "@/lib/posts";

export const Route = createFileRoute("/blog/")({
  loader: () => {
    const posts = listPosts();
    const mismatches = diffAgainstContentPosts(CONTENT.writing.posts);
    if (mismatches.length > 0) {
      // Surface in server + browser logs so drift is visible immediately.
      // Both sources are preserved as-is — no silent overwrite.
      console.warn("[blog] frontmatter / content.ts mismatch:\n" + mismatches.join("\n"));
    }
    return { posts, mismatches };
  },
  head: () => ({
    meta: [
      { title: "Writing — Ahmed Hinedy" },
      {
        name: "description",
        content:
          "Essays on frontend architecture, tradeoffs, and the decisions behind the interfaces — by Ahmed Hinedy.",
      },
      { property: "og:title", content: "Writing — Ahmed Hinedy" },
      {
        property: "og:description",
        content:
          "Essays on frontend architecture, tradeoffs, and the decisions behind the interfaces.",
      },
      {
        property: "og:image",
        content: "https://hinedy.vercel.app/og-default.png",
      },
      { name: "twitter:image", content: "https://hinedy.vercel.app/og-default.png" },
      { name: "twitter:title", content: "Writing — Ahmed Hinedy" },
      {
        name: "twitter:description",
        content:
          "Essays on frontend architecture, tradeoffs, and the decisions behind the interfaces.",
      },
      { property: "og:site_name", content: "Ahmed Hinedy" },
      { property: "og:url", content: "https://hinedy.vercel.app/blog" },
    ],
    links: [{ rel: "canonical", href: "https://hinedy.vercel.app/blog" }],
  }),
  component: BlogIndex,
  pendingComponent: BlogIndexSkeleton,
});

function formatDate(iso: string) {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

function BlogIndex() {
  const { posts, mismatches } = Route.useLoaderData();

  return (
    <BlogShell>
      <section className="mx-auto max-w-[1440px] px-6 md:px-10">
        <header className="grid grid-cols-12 gap-x-6 pt-12 pb-14 md:pt-16 md:pb-20">
          <div className="col-span-12 md:col-span-3 mb-6 md:mb-0">
            <div className="section-label">{CONTENT.writing.sectionLabel}</div>
          </div>
          <div className="col-span-12 md:col-span-9">
            <h1 className="font-display text-[clamp(3rem,9vw,8rem)] leading-[0.95] text-ink">
              Can you articulate your reasoning?
            </h1>
            <p className="mt-8 max-w-xl text-lg text-ink/85">
              Essays on frontend architecture, tradeoffs, and the decisions behind the interfaces.
            </p>
          </div>
        </header>

        {mismatches.length > 0 ? (
          <div className="border border-accent bg-paper p-6 mb-12 font-mono text-xs text-ink space-y-2">
            <div className="uppercase tracking-widest text-accent">
              // frontmatter ⇔ content.ts mismatch
            </div>
            {mismatches.map((m: string) => (
              <div key={m}>{m}</div>
            ))}
          </div>
        ) : null}

        <ol className="border-t border-rule">
          {posts.map((post: PostMeta, i: number) => (
            <PostRow key={post.slug} post={post} index={i} />
          ))}
        </ol>

        <div className="py-16">
          <Link
            to="/"
            className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-accent transition-colors"
          >
            ← back to index
          </Link>
        </div>
      </section>
    </BlogShell>
  );
}

// Hovering anywhere on the row brings up the plate's faint colour; the plate
// itself stays non-interactive so the whole row reads as one link.
function PostRow({ post, index }: { post: PostMeta; index: number }) {
  const [hover, setHover] = useState(false);
  return (
    <li className="border-b border-rule">
      <Link
        to="/blog/$slug"
        params={{ slug: post.slug }}
        className="grid grid-cols-12 gap-x-6 py-8 md:py-10 group items-start"
        onPointerEnter={(e) => e.pointerType !== "touch" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setHover(true)}
        onBlur={() => setHover(false)}
      >
        <div className="col-span-12 md:col-span-3 mb-3 md:mb-0">
          <div className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground md:pt-3">
            <span className="text-ink">{String(index + 1).padStart(2, "0")}</span>
            <span className="mx-2">·</span>
            <time dateTime={post.publishedAt}>{formatDate(post.publishedAt)}</time>
          </div>
          <PostArt
            slug={post.slug}
            revealed={hover}
            interactive={false}
            className="hidden md:block mt-5 w-28"
          />
        </div>
        <div className="col-span-12 md:col-span-9">
          <h2 className="font-display text-3xl md:text-5xl leading-[1.02] text-ink group-hover:text-accent transition-colors text-pretty">
            {post.title}
          </h2>
          <p className="mt-3 text-base md:text-lg text-ink/80 max-w-2xl text-pretty">
            {post.summary}
          </p>
          <div className="mt-4 font-mono text-[11px] uppercase tracking-widest text-muted-foreground group-hover:text-accent transition-colors">
            read →
          </div>
        </div>
      </Link>
    </li>
  );
}
