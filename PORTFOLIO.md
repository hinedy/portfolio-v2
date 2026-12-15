# PORTFOLIO.md

Canonical spec for hinedy.vercel.app. This file is the source of truth for
voice, information architecture, and section-level behavior. Code in
`src/lib/content.ts` and `src/routes/*` serves this spec — not the other way
around. When the spec changes, update this file in the same change as the
code.

Section numbers (§N) are stable — they are referenced from code comments and
from prior conversation history. Do not renumber existing sections; append
new ones.

---

## §1 — Purpose & audience

A portfolio for a Product Frontend Engineer aimed at technical readers
(founders, CTOs, senior engineers) evaluating how someone thinks, not what
they've clicked "install" on. The site's job is to answer, in order:

1. How do you think? (Position)
2. Can you prove it? (Evidence)
3. What principles repeat across projects? (How I Decide)
4. Did other people notice? (Signal)
5. Can you articulate your reasoning? (Writing)
6. What are you exploring now? (Lab)
7. Want to solve another hard problem? (Contact)

Not a marketing site. No hero CTA button, no "trusted by" logo strip, no
generic value props. The reader is assumed to be capable of forming their
own conclusions if shown real evidence.

---

## §2 — Voice & tone

- Systems-thinking, not features-thinking. Talk about constraints,
  tradeoffs, boundaries, and lifecycle — not tool names in isolation.
- Plain prose over adjectives. "Reduced main bundle ~49.5%" beats "blazing
  fast." Numbers where they exist, silence where they don't.
- First person, past tense in case studies. Present tense in principles.
- No marketing verbs (empower, unlock, revolutionize, seamless).
- Every claim is either quantified, attributed, or provable from the case
  study text underneath it. Nothing floats.

### Annotation motif

Monospaced `// like this` inline comments appear in specific places only:

**Allowed:**

- Hero portrait caption (`// rendered, not photographed`)
- Tradeoff annotations inside each case study (`// tradeoff: …`)
- Evidence hover callouts from Decisions rows (`// evidence: MedX, Revixir`)
- Footer colophon (`// set in Big Shoulders Display, Inter, Space Mono`)

**Banned:**

- Top nav (would read as decoration)
- Section headings
- Blog post bodies
- Anywhere the annotation would exceed one line

Use the motif to signal _authorial commentary on the work_, not to style
random UI chrome.

---

## §3 — Information architecture

Seven sections on the index route. Nav exposes six; Signal is scroll-only.

| #   | Section      | Anchor       | Nav label                        |
| --- | ------------ | ------------ | -------------------------------- |
| 01  | POSITION     | `#position`  | "About"                          |
| 02  | EVIDENCE     | `#evidence`  | "Work"                           |
| 03  | HOW I DECIDE | `#decisions` | "How I decide"                   |
| 04  | SIGNAL       | `#signal`    | — (not in nav)                   |
| 05  | WRITING      | `/blog`      | "Writing" (routes to blog index) |
| 06  | LAB          | `#lab`       | "Lab"                            |
| 07  | CONTACT      | `#contact`   | "Contact"                        |

Nav labels are plain words a visitor doesn't have to decode. Section
headings on the page keep their own names (POSITION, EVIDENCE, …); only the
menu wording differs. Anchor ids never change with the label — external
links and prior conversation reference them (e.g. `#decisions`, which
predates the "How I decide" label).

Blog lives at `/blog` and `/blog/:slug`, MDX-backed via `src/lib/posts.ts`.

Each case study has its own page at `/work/:slug` (`src/routes/work.$slug.tsx`),
keyed by the case study's `slug` in `content.ts`: `/work/medx`,
`/work/revixir`, `/work/supplytech`. There is no `/work` index; the Evidence
section on `/` is the index. Case pages are not in the nav.

### Section rail (home only)

At ≥1280px (Tailwind `xl`) the index route pins the section numbers 00–07
in a thin mono rail, fixed and vertically centred in the left gutter, 140px
left of the content column's edge and at least 24px from the window edge.
To keep the numbers clear of the content on laptops, the home page (only)
widens its left margin from 1280px: the column's left edge never sits
closer than 128px to the window (`PageShell railRoom`, `.rail-room` in
`styles.css`; header and footer move with it). That leaves about 76px of
clear space on laptops and about 112px on wide screens, apart from the
content and the halftone band behind section labels
(`src/components/SectionRail.tsx`). 00 is the hero (`#top`, label
`hero.sectionLabel`); 01–07 are the sections in the table above. Numbers
and names are split from each section's `sectionLabel` in `content.ts` —
never duplicated as strings. The current section (IntersectionObserver on
a band ~40% down the viewport) is accent-coloured with a short leading
rule and `aria-current="location"`; others are muted. Hover or focus
reveals the section name; click is a plain in-page anchor jump. The only
motion is the colour/opacity change on hover/active, and none under
`prefers-reduced-motion`. Hidden below 1280px; the top bar and mobile menu
remain the primary navigation.

### Command menu (⌘K)

An extra way in, not a replacement for the nav. `⌘K` / `Ctrl+K` toggles it
on every page; `/` opens it when focus isn't in a text field. On desktop a
`[ ⌘K ]` hint (`[ CTRL K ]` off Apple platforms) sits after the role line in
the top bar; mobile has no trigger, since the `[ menu ]` sheet already lists
every destination.

- Built from scratch in `src/components/CommandMenu.tsx` (hotkey and label
  hooks in `src/lib/command-menu.ts`). No palette library.
- Every entry is derived from `CONTENT`, never retyped: Sections (nav items
  plus Lab, in the order above; Signal stays out, matching the nav), Case
  studies (each opens its page, `/work/{slug}`), Writing posts, Lab items
  (external), and Actions (copy email, open
  each `contact.social` profile).
- Filter: substring on the label first, then hidden keywords (slug, decision
  surface, thesis, Lab meta), then a tight in-order fuzzy match. With a query,
  the best-matching group moves to the top.
- Combobox + listbox pattern: `aria-activedescendant`, arrow keys and Enter,
  Esc closes, focus trapped and returned to the trigger, body scroll locked.
- Same spec-sheet chrome as the rest of the site: one ink rule border, mono
  group labels, no radius, no shadow, no transitions. The caret is a static
  accent block, so nothing animates while idle.
- No `//` annotation inside it: it's UI chrome (§2).

---

## §4 — Annotation motif (detail)

See §2 for the allow/deny list. Additional rules:

- One line only. If it wraps, cut it or move it to prose.
- Rendered in `Space Mono` at the same size as body text, muted color.
- Never used as a heading — always adjacent to the thing it comments on.
- The hover callout in the Decisions table (`// evidence: X, Y`) joins
  multiple evidence refs with `, ` (comma + space).

---

## §6 — Section-by-section content spec

All copy lives in `src/lib/content.ts` under the `CONTENT` const.

Section-number labels on the index (`00 / Hero` and every `SectionHeader`
label, `01`–`07`) sit on a quiet print texture: the `section-grain` utility
in `src/styles.css`, a Bayer 4x4 dither ramp (5/16 → 0 over ~240px, in a
band at least 256px wide and 10px above and below the label) in
`--rule` over `--background`. Two colours, 2px cells, CSS mask only, never
animated. It is print texture, not an annotation (§2) — don't spread it to
other labels or the blog.

### 01 / POSITION

Four lines of body prose (`position.body: string[]`). Framing question:
"How do you think?" One annotation chip (`position.annotation` = "manifesto")
labels the section, sitting in the aside column left of the body. No links,
no lists. If a fifth line is ever added, cut one first — four is the shape.

### 02 / EVIDENCE

Framing question: "Can you prove it?" Three case studies, each following
the same six-part structure:

1. `context` — what the product is and who it serves.
2. `theProblem` — what the platform needed to do.
3. `whyThisWasDifficult` — the actual constraints (not vague "complex").
4. `whatWeChanged` — the shipped work, with numbers where they exist.
5. `tradeoffs` — a one-line `annotation` (`// tradeoff: …`) plus a
   `detail` paragraph explaining the choice made and what was traded.
6. `whatIdDoDifferently` — one paragraph, honest and specific.

Plus metadata: `title`, `slug` (URL segment for `/work/:slug`), `category`
("Production" | "Discontinued" | "MVP"), `url`, `image`, `owned` (role),
`decisionSurface` (tech list), `thesis` (one-line claim the case study
substantiates).

Three case studies, in this order: MedX, Revixir, SupplyTech. Order sets the
`Case NN` number on both the home card and the case page.

#### Home card vs. case page

- **Home (`#evidence`)** renders a short card per case study
  (`CaseStudyCard` in `src/components/CaseStudy.tsx`) in two columns. The
  narrow left column holds `Case NN / Category`, the title, a small 4:3
  sketch cover under the title, then `owned` and `decision surface`. The
  wide right column holds the `thesis` as the headline, a one-sentence
  snippet (the first sentence of `context`), and a `read the case →` link
  to `/work/:slug`. No mark and no external `url` on the card.
- **Case page (`/work/:slug`)** renders the full six-part write-up
  (`CaseStudyFull`, same file) in the same spec-sheet layout, with the same two-tone cover, the title
  as the page `<h1>`, the external `url`, a back link to `/#evidence`, and
  a link to the next case study (wrapping from the last to the first). Its
  own `<title>` (`{title} — {meta.name}`), description (`thesis`), og/twitter
  tags and canonical are derived from `content.ts`.
- The "What We Changed" block carries `id="what-we-changed"` — the target
  of the Decisions cross-reference (§12).

#### Case-study mark (optional)

Each case study may set `mark: "medx" | "revixir" | "supplytech"`. It renders
as an inline monochrome SVG at the top of the left aside (above the
`Case NN / Category` label), 48×48px on mobile and 64×64px from `lg` up, in
`text-ink/70`. Rules:

- One mark component per case study, in `src/components/marks/`, resolved
  through the `MARKS` map. Marks are identifiers, not branding.
- `currentColor` strokes/fills only. Never the accent orange. No gradients.
- No animation, no hover state.
- Visual direction (locked):
  - **MedX** — one larger node + 3–4 smaller nodes joined by thin lines
    (abstract graph, not a medical cross).
  - **Revixir** — a rectangle divided into 3–4 unequal regions by hairline
    rules (not stacked cubes).
  - **SupplyTech** — a row of 4–5 shapes joined by arrows, one node
    visibly constricted to signal a bottleneck.
- If `mark` is omitted, render nothing — no placeholder box.

#### Case-study cover (optional)

Each case study may set `cover: { field, bloom, ink, signal }` in
`content.ts`. `CaseCover` (`src/components/CaseCover.tsx`) paints it in two
variants from the same field and inks:

- **Home card, `variant="sketch"`:** a small 4:3 plate in the left column
  under the title, with a mono caption `Fig. NN` (plus `/ hover for colour`
  on hover-capable devices). It is a schematic of the product in an app
  window: an operations dashboard for MedX, a permissions grid for Revixir,
  a warehouse map for SupplyTech. Strokes stay thick so the dither keeps
  them solid at card size.
- **Case page, `variant="mark"`:** a full-width plate at the top of the
  right column (`CaseFigure`), 16:9 on mobile and 12:5 from `md` up, with a
  `border-rule` frame and the caption `Fig. NN / {title}` plus the hover
  hint. It is the case study's mark geometry, ported 1:1 from
  `src/components/marks/`, on the field: a light-to-mid gradient
  (`field`), one soft `bloom`, a hairline spec grid, the mark body in a deep
  `ink` and its one highlighted element in `signal`. It stays dithered when
  the case is opened.
- Both are painted in code. Never a screenshot, never client data.
- Both render through `DitherReveal` (see "Dither reveal" below). The field
  stays light and the ink stays deep, so luminance carries the dithered
  state.
- Client-only: SSR and the first client render get an empty `bg-paper`
  plate of the same size, so nothing shifts on hydrate.
- If `cover` (or `mark`) is omitted, render nothing — no placeholder plate.

#### Dither reveal (every dithered image)

`src/components/DitherReveal.tsx` is a WebGL port of image-wave-reveal and
is shared by the hero plate, the case covers and the post plates.

- **Motion follows the image-wave-reveal playground's default controls:**
  reveal radius 0.5, softness 1, pixel size 2, wave speed 0.2, wave
  frequency 0.7, wave amplitude 0.5, mouse radius 0.5. At frequency 0.7 the
  wave is one slow, wide sway, not a ripple pattern. The image is zoomed in
  just enough that the sway never shows an edge.
- **Still until the pointer arrives.** The wave's clock runs only while
  the pointer is over the image, so nothing moves on load or at idle.
- **The colour is very faint.** The flashlight shows the source's own
  colours, calmed (35% toward grey) and lifted toward `--paper` (`soft`,
  0.4), at half strength over the dither at most (`strength`, 0.5), so the
  revealed view stays close to the dithered one.
- Reduced motion: the still frame only; hover fades in the same faint
  colour with no wave.

### 03 / HOW I DECIDE

See §12 for the full spec — table layout is load-bearing here.

### 04 / SIGNAL

Framing question: "Did other people notice?" Testimonial quotes with
`name`, `provenance` (project + role, e.g. "MedX — CTO"), and `quote`.
Provenance format is `"{project} — {role}"` with an em dash. Full quote
text is preserved in content; truncation is a UI concern.

### 05 / WRITING

Framing question: "Can you articulate your reasoning?" References blog
posts by `slug`; actual content lives in `content/posts/*.mdx`. Do not
duplicate post content into `content.ts`.

#### Post plates

Each post has a generative image seeded from its slug, one motif per essay:
`best-practices` is a tidy grid that drifts and fades further down,
`bundle` is a treemap cut in half (dense top, pale bottom), and `cookies`
is a bitten cookie with a trail of crumbs. No client data, no photos.

- Source: `public/post-art/{slug}.png` (full colour, portrait 456:630).
- On the post page it sits in the left meta column under the date. In the
  /blog index it's a small thumbnail per row. Both render through
  `src/components/PostArt.tsx`, which wraps `DitherReveal`.
- Two tones only, `--ink` on `--paper`, so it inverts under `.dark`.
  Still until the pointer arrives. The post plate gets the faint colour
  flashlight on hover (see "Dither reveal"). The index thumbnail shows the
  same faint colour while its row is hovered or focused. Reduced motion
  keeps the still frame and fades the colour in with no wave.
- Not on the home Writing list.
- Adding or retitling a post: run `node scripts/generate-post-art.mjs`
  and commit the PNGs it writes. The build doesn't run it. Unknown slugs
  fall back to the grid motif.

#### Related block (end of each post)

Every `/blog/:slug` page ends with a ruled two-row table, mono row
labels, no card chrome, placed above "← all writing":

- **Related work** — one case study or Lab item. Stored per post in
  `writing.posts[].related` as `{ kind: "case" | "lab", ref, why }`.
  `ref` is the item's `title` (same convention as `evidenceRefs`); `why`
  is one line in Ahmed's voice. Only claim a connection that both the
  post and the case/Lab text support. An unknown `ref` throws.
- **Next post** — derived, not stored: the next post in publish order
  (oldest → newest), the newest wrapping back to the oldest.

A case study links to its own page, `/work/{slug}` (e.g. `/work/medx`);
a Lab item links to its row on the home page, `#lab-{slug}` (e.g.
`#lab-codebase-guardrails`). Lab anchors come from `itemAnchorId()` in
`src/lib/related.ts`; don't rename a title without expecting its anchor to
change.

### 06 / LAB

Framing question: "What are you exploring now?" See §13.

### 07 / CONTACT

Framing question: "Want to solve another hard problem?" One line of prose,
email, tel, and social links (GitHub, DEV, LinkedIn, Behance).

---

## §8 — Microcopy lock

Replace conventional resume/portfolio vocabulary with the terms below.
These are locked — do not swap in synonyms.

| Conventional     | Locked replacement  |
| ---------------- | ------------------- |
| Stack / Tools    | `chosen because...` |
| Role             | `owned`             |
| Tech             | `decision surface`  |
| Duration         | `time invested`     |
| Outcome / Impact | `what changed`      |

`chosen because...` is rate-limited to 2–3 uses per page — it's a device,
not a pattern. `owned` is the only role label; do not use "Lead", "Senior",
"Contributor" as role synonyms unless it's the literal external title.

Also locked:

- `meta.role` = `"Product Frontend Engineer"` (not "Frontend Software
  Engineer", not "Senior Frontend Developer"). Feeds `<title>`, meta
  description, `og:title`, and the topbar.

---

## §11 — Hero layout & portrait

- Headline: "Software gets complicated long before it gets big."
- Sub: "I design interfaces around constraints, tradeoffs, and the people
  who have to maintain them."
- Portrait: ASCII, not photographic. Source in `src/lib/ascii-portrait.ts`,
  rendered by `src/components/AsciiPortrait.tsx`.
- Portrait annotation (one of the four permitted uses of the motif):
  `// rendered, not photographed`.
- Motion: subtle only. No parallax, no auto-playing video, no scroll-jacking.
  The portrait may animate on mount; nothing else in the hero should.
- Companion plate: a 3:1 dithered strip directly under the portrait, the
  same width, in a `border-rule` / `bg-paper` frame, captioned like a
  spec-sheet figure (`hero.plateCaption`, "Fig. 02 — Calibration chart,
  2-tone Bayer 4×4"). It is a figure caption, not the annotation motif.
  Rendered by `src/components/HeroPlate.tsx` through `DitherReveal`: two
  tones, `--ink` on `--paper`, so it follows `.dark`. It is still on mount
  and at idle. The cursor brings the faint colour flashlight and the slow,
  wide wave of the playground defaults (see "Dither reveal"); under reduced
  motion hover fades the colour in with no wave. Without
  WebGL the plate is not rendered.
- Plate source: `src/lib/hero-plate.ts`, the one place the picture comes
  from. `HERO_PLATE_SOURCE = null` draws an abstract calibration chart on
  a canvas: a graded disc, an off-axis slab, colour bars and a grey wedge
  on a gridded sheet. Set it to a same-origin path in `/public` to use a
  real image instead (wide images suit the 3:1 crop). Never client
  screenshots.
- Typography: headline in `Big Shoulders Display`, body in `Inter`,
  annotations in `Space Mono`. This trio is the entire type system.

---

## §11a — Hero metadata block

A five-row metadata block (`hero.metadata`) renders below the sub-copy in the
text column (not adjacent to the portrait), at every breakpoint — in the text
column for two-column layouts, and in the same position (after sub, before
portrait) for stacked layouts.

- Each row is a `{ label, value }` pair rendered in `Space Mono` at `11px`,
  uppercase labels with wide tracking, values in normal case.
- This is **portfolio-level metadata**, not portrait-render metadata. It
  previews facts about the site itself, not the ASCII rendering process.
- Labels/values are derived from existing data in `src/lib/content.ts`:

  | Label    | Value & derivation                                                         |
  | -------- | -------------------------------------------------------------------------- |
  | DOCUMENT | Portfolio Specification — describes the page itself                        |
  | SYSTEMS  | `Operational • Multi-tenant • Data-heavy` — system traits across case studies |
  | DOMAINS  | `Healthcare • Logistics • Marketplace` — domains in MedX, SupplyTech, Revixir |
  | EVIDENCE | `3 production case studies` — count of items in `evidence.caseStudies`     |
  | AUTHOR   | `Ahmed Hinedy` — from `meta.name`                                          |

- **Content rule**: every value must be derived from existing data in
  `content.ts`. If a future edit changes case study count or author name,
  this block must be updated in the same change (see §14).

---

## §11b — Hero index

A slim line of links under the hero plate (Fig. 02), in the plate's column,
so the headline side stays as it is. It is a `nav` (accessible name
`hero.indexLabel`, "Index") under a `border-rule` top rule, one row per
group, the group name taken from its section label without the number:

| Group      | Links                               | Link target                      |
| ---------- | ----------------------------------- | -------------------------------- |
| `EVIDENCE` | every `evidence.caseStudies` title  | `/work/{slug}` (the case page)   |
| `WRITING`  | the newest post by `publishedAt`    | `/blog/{slug}`                   |
| `LAB`      | every `lab.items` title             | `#lab-{slug(title)}` on `/`      |

- Mono 11px; group names muted, links in `--ink` with a `--rule` underline
  that turns `--accent` on hover. Visible focus ring. No other motion.
- Links wrap within the row; a long title truncates. No numbers, leaders
  or right tags: it is a way in, not a second table of contents.
- Every string comes from `content.ts`. The only new copy is
  `hero.indexLabel`. Lab `li`s carry the matching stable ids (`lab-…`)
  through `itemAnchorId` in `src/lib/related.ts`.
- Lab links stay on the site (on-page anchor), not the item's external URL.

---

## §12 — Decisions table (03 / HOW I DECIDE)

The most opinionated section on the site. Everything here is load-bearing.

### Epigraph

A single line rendered above the table at `clamp(1.75rem, 4vw, 3.5rem)` in
`Big Shoulders Display`:

> Every technical decision optimizes something — and taxes something else.

This is the thesis every row exists to support. It is the strongest,
quotable line in the whole content set on purpose. Do not weaken it,
soften it, or split it.

### Row schema

Each row has:

- `category` — mono label (e.g. "Performance", "Architecture"). Space Mono.
- `statement` — the headline claim. Inter, weight/size scaled by `weight`.
- `explanation` — 1–2 sentences of reasoning. Secondary weight.
- `note` (optional) — a current-tooling preference secondary to the
  principle. Muted color. Only used where the principle is durable but the
  tool choice is contingent (e.g. State row → Zustand / React Query).
- `evidenceRefs` — array of case study titles this claim is proven by in
  the Evidence section. `[]` means no cross-reference.
- `weight` — 0–5, drives visual weight of the `statement` only.

### Visual weight

`weight` maps continuously to typography, not a binary linked/unlinked
toggle:

- `font-weight: 400 + (weight / 5) * 300`
- `font-size: 1.0625 + (weight / 5) * 0.375rem`

Heavier claims render larger and bolder. This is the ONLY place on the
site where weight variation is applied — do not extend the pattern
elsewhere.

### Row order

Authorial, not weight-derived. Ordering is set explicitly in `content.ts`
by the author. Current order:

`Performance, Architecture, Product, Requirements, Teams, State, Code,
APIs, Components, Forms`

`weight` and order are decoupled on purpose — some low-weight rows
(Requirements) sit high in the list because they set up the rows below.

### Non-technical rows

At most two rows may be non-technical (about how work is scoped or
requirements are gathered). Currently: **Requirements** and **Product**.
This cap is a discipline against the section drifting into generic
consulting-speak.

### Cross-reference behavior

- Rows with `evidenceRefs.length > 0` render as `<button>`, hover with
  `bg-paper`, and reveal an annotation callout
  `// evidence: {evidenceRefs.join(", ")}`.
- Clicking navigates to the first referenced case study's page at
  `/work/{slug}#what-we-changed` (titles resolve to slugs via
  `src/lib/case-studies.ts`). On arrival that block is centered and
  briefly highlighted. Rows with more than one ref still go to the first;
  the callout lists all of them.
- Rows with `evidenceRefs: []` render as `<div>` — no hover, no callout,
  standard weight. Do NOT add placeholder or fake references to
  "activate" a row visually.
- Never add an `evidenceRef` without checking that the referenced case
  study text actually substantiates the claim.

---

## §13 — Lab (06 / LAB)

Framing question: "What are you exploring now?" Small, honest list of
in-progress or recently published side work.

Row schema per item:

- `title` — artifact name.
- `description` — 1–2 sentences.
- `meta` — array of `{ label, value }` pairs (artifact, category, state).
  `state` is one of "active", "published", "archived", optionally
  followed by a version (e.g. "active · v0.2.0").
- `url` — canonical link (usually GitHub).
- Optional `npmUrl`, `demoUrl`, `showcaseUrl` — rendered as separate
  small links, not merged into one.
- Optional `showcaseLabel` — link text for `showcaseUrl` (defaults to
  "21st.dev"). Set it whenever the showcase lives elsewhere, and say
  "sample" when the linked artifact is illustrative rather than real.

No screenshots, no cards, no status badges beyond the `state` value.
The layout must support N items but ships with only the ones that
genuinely exist — no placeholders.

In the top nav as "Lab" (anchor `#lab`). Signal stays scroll-only. Also listed in the command menu (§3), with each Lab item
as an external link.

---

## §14 — Maintenance rule

Any change to content, section structure, or section-level behavior
updates three things in the same change:

1. `src/lib/content.ts` (or the referenced MDX file, for blog posts).
2. The affected route in `src/routes/`.
3. This file (`PORTFOLIO.md`).

If a change can't be described here without contradicting an existing
section, the direction itself is changing — say so explicitly and revise
the affected §N, don't quietly diverge.

Agents working on this project should read `PORTFOLIO.md` before touching
content or the Decisions/Evidence/Lab sections. `AGENTS.md` points here.

---

## §15 — Machine-readable surfaces

Agent-facing layers over the locked content. They add no copy of their own
beyond structural glue; all substantive text is serialized from
`content.ts` / the MDX files. If §6 content changes, these update
automatically because they derive from the same sources.

### llms.txt

`public/llms.txt` — static agent guide following the llmstxt.org shape:
identity blockquote, "when to use / when not to use", reading instructions,
page list, contact. Keep it in sync with slugs and section names when they
change.

### Markdown content negotiation

Requests sending `Accept: text/markdown` are answered by
`src/lib/markdown.ts` via the server entry (`src/server.ts`) before SSR:

- `/` → full portfolio serialized from `CONTENT`.
- `/blog` → essay index.
- `/blog/{slug}` → post title/date + raw MDX body, then the Related
  work and Next post lines (§6, 05 / WRITING).
- `/work/{slug}` → that case study in full (same serializer as `/`).
  `/` keeps every case study in full and adds each one's page URL.
- Anything else → real 404 with a markdown body listing available pages.
- `/api/*` is excluded from negotiation.

All responses carry `Vary: Accept, Accept-Encoding`. Markdown variants are
derived views — do not edit them to change content; change the source and
per §14.

### JSON-LD

Root head ships `Person` + `WebSite` blocks derived from `content.ts`
(`name`, `description`, `sameAs` from `contact.social`, `knowsAbout`).
Blog posts ship `Article`. Case pages (`/work/{slug}`) ship `Article` too
(headline from `title` + `thesis`, description from `context`, keywords from
`decisionSurface`, author from `meta`). Fields must stay derived from
`content.ts`, not hardcoded duplicates.

### Sitemap

`scripts/generate-sitemap.mjs` (runs before `vite build`) lists `/`, `/blog`,
every `/blog/{slug}`, and every `/work/{slug}`. Case slugs are read from the
`evidence.caseStudies` block of `content.ts`.

### Share images

- Site, home and /blog: `public/og-default.png`.
- Each post: `public/og/{slug}.png`, a 1200x630 card baked by
  `scripts/generate-post-art.mjs`. The card has the title and date in the
  og-card layout (Big Shoulders and Space Mono, rendered with
  `@vercel/og`), with the post's plate as a Bayer-dithered panel on the
  right. It's a 1-bit PNG whose palette has exactly two entries, `--ink`
  #17110d and `--paper` #f4f0e7. The accent bar is drawn in ink, so the
  card stays two-colour.
- `blog.$slug.tsx` points `og:image` and `twitter:image` at the post's
  card and sets width, height and alt. `/api/og?title=` still works as
  a generic card but no page references it.
