import { CONTENT } from "./content";
import { listPosts, getPost } from "./posts";
import { caseStudyPath, getCaseStudy } from "./case-studies";
import { getPostLinks } from "./related";

// Machine-readable markdown variants of the site, served when a request
// sends `Accept: text/markdown` (see server.ts). Content is serialized
// from the locked CONTENT model — PORTFOLIO.md §14 applies to anything
// these render.

const SITE = "https://hinedy.vercel.app";

function caseStudyMd(cs: (typeof CONTENT.evidence.caseStudies)[number]): string {
  const lines: string[] = [];
  const meta: string[] = [
    `owned: ${cs.owned}`,
    `decision surface: ${cs.decisionSurface.join(", ")}`,
  ];
  if ("url" in cs && cs.url) meta.push(`link: ${cs.url}`);
  meta.push(`page: ${SITE}${caseStudyPath(cs)}`);
  lines.push(`### ${cs.title} (${cs.category})`);
  lines.push("");
  lines.push(cs.thesis);
  lines.push("");
  lines.push(meta.join(" · "));
  lines.push("");
  const sections: Array<[string, string | readonly string[]]> = [
    ["Context", cs.context],
    ["The Problem", cs.theProblem],
    ["Why This Was Difficult", cs.whyThisWasDifficult],
    ["What We Changed", cs.whatWeChanged],
    ["What I'd Do Differently", cs.whatIdDoDifferently],
  ];
  for (const [label, body] of sections) {
    lines.push(`**${label}.**`);
    lines.push("");
    for (const p of Array.isArray(body) ? body : [body]) {
      lines.push(p);
      lines.push("");
    }
  }
  lines.push(cs.tradeoffs.annotation);
  lines.push("");
  lines.push(cs.tradeoffs.detail);
  return lines.join("\n");
}

function homeMarkdown(): string {
  const { hero, position, evidence, decisions, signal, writing, lab, contact } = CONTENT;
  const out: string[] = [];

  out.push(`# ${hero.headline}`);
  out.push("");
  out.push(hero.sub);
  out.push("");

  out.push(`## ${position.sectionLabel} — ${position.question}`);
  out.push("");
  out.push(...position.body.flatMap((p) => [p, ""]));

  out.push(`## ${evidence.sectionLabel} — ${evidence.question}`);
  out.push("");
  for (const cs of evidence.caseStudies) {
    out.push(caseStudyMd(cs));
  }

  out.push(`## ${decisions.sectionLabel} — ${decisions.question}`);
  out.push("");
  out.push(`> ${decisions.epigraph}`);
  out.push("");
  for (const d of decisions.items) {
    const refs = d.evidenceRefs.length > 0 ? ` (evidence: ${d.evidenceRefs.join(", ")})` : "";
    out.push(`**${d.category}.** ${d.statement}${refs}`);
    out.push("");
    out.push(d.explanation);
    if ("note" in d && d.note) {
      out.push("");
      out.push(d.note);
    }
    out.push("");
  }

  out.push(`## ${signal.sectionLabel} — ${signal.question}`);
  out.push("");
  for (const q of signal.quotes) {
    out.push(`> "${q.quote}" — ${q.name} (${q.provenance})`);
    out.push("");
  }

  out.push(`## ${writing.sectionLabel} — ${writing.question}`);
  out.push("");
  for (const p of writing.posts) {
    out.push(`- [${p.title}](${SITE}/blog/${p.slug}) — ${p.publishedAt}. ${p.summary}`);
  }
  out.push("");

  out.push(`## ${lab.sectionLabel} — ${lab.question}`);
  out.push("");
  for (const item of lab.items) {
    out.push(`- **${item.title}** — ${item.description}`);
    out.push(`  ${item.url}`);
  }
  out.push("");

  out.push(`## ${contact.sectionLabel} — ${contact.question}`);
  out.push("");
  out.push(contact.line);
  out.push("");
  out.push(`Email: ${contact.email} · Tel: ${contact.tel}`);
  for (const [name, url] of Object.entries(contact.social)) {
    out.push(`${name}: ${url}`);
  }
  return out.join("\n").replace(/\n{3,}/g, "\n\n");
}

function casePageMarkdown(cs: (typeof CONTENT.evidence.caseStudies)[number]): string {
  // Reuse the home serializer, promoting its h3 to the page title.
  return [
    caseStudyMd(cs).replace(/^### /, "# "),
    "",
    `Part of ${CONTENT.evidence.sectionLabel} in the portfolio of ${CONTENT.meta.name}: ${SITE}/`,
  ].join("\n");
}

function blogIndexMarkdown(): string {
  const out: string[] = [];
  out.push("# Writing — Ahmed Hinedy");
  out.push("");
  out.push("Essays on frontend architecture, tradeoffs, and the decisions behind the interfaces.");
  out.push("");
  for (const p of listPosts()) {
    out.push(`## [${p.title}](${SITE}/blog/${p.slug})`);
    out.push("");
    out.push(`Published ${p.publishedAt}. ${p.summary}`);
    out.push("");
    out.push(`Read as markdown: request this URL with \`Accept: text/markdown\`.`);
    out.push("");
  }
  return out.join("\n");
}

function notFoundMarkdown(pathname: string): string {
  return [
    "# Not found",
    "",
    `\`${pathname}\` does not exist on this site.`,
    "",
    "Available pages:",
    `- [Index](${SITE}/): full portfolio`,
    `- [/blog](${SITE}/blog): essay index`,
    ...CONTENT.evidence.caseStudies.map(
      (cs) => `- [${caseStudyPath(cs)}](${SITE}${caseStudyPath(cs)}): ${cs.title} case study`,
    ),
    `- [/llms.txt](${SITE}/llms.txt): machine-readable site guide`,
    "",
    `Known essay slugs: ${listPosts()
      .map((p) => p.slug)
      .join(", ")}.`,
  ].join("\n");
}

export async function renderMarkdownRoute(
  pathname: string,
): Promise<{ status: number; body: string }> {
  if (pathname === "/" || pathname === "") return { status: 200, body: homeMarkdown() };
  if (pathname === "/blog") return { status: 200, body: blogIndexMarkdown() };
  if (pathname.startsWith("/work/")) {
    const cs = getCaseStudy(pathname.slice("/work/".length).replace(/\/$/, ""));
    if (cs) return { status: 200, body: casePageMarkdown(cs) };
  }
  const post = getPost(pathname.replace(/^\/blog\//, ""));
  if (pathname.startsWith("/blog/") && post) {
    return {
      status: 200,
      body: [
        `# ${post.title}`,
        "",
        `${post.summary}`,
        "",
        `Published ${post.publishedAt} by Ahmed Hinedy.`,
        "",
        post.body.trim(),
        ...relatedMarkdown(post.slug),
      ].join("\n"),
    };
  }
  // ponytail: exact-match routing only; add per-section routes if agents ask
  return { status: 404, body: notFoundMarkdown(pathname) };
}

// Same two rows the post page ends with (PORTFOLIO.md §6, 05 / WRITING).
function relatedMarkdown(slug: string): string[] {
  const { related, next } = getPostLinks(slug);
  const out: string[] = [];
  if (related) {
    const kind = related.kind === "case" ? "Case study" : "Lab";
    out.push(
      `- Related work: [${related.title}](${SITE}${related.href}) (${kind}). ${related.why}`,
    );
  }
  if (next) out.push(`- Next post: [${next.title}](${SITE}/blog/${next.slug})`);
  return out.length ? ["", "---", "", ...out] : [];
}
