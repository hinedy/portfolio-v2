// Locked content asset — restructured from the original resume.tsx to match
// the IA, copy, and voice locked in PORTFOLIO.md (§6, §8).
// Source material for evidence/signal sections pulled from the original
// resume.tsx DATA object (work, testimonials, featuredProjects) and
// restructured into the new six-part case-study format and provenance-tagged
// signal format. Blog posts are unchanged — see WRITING section, which
// references the existing .mdx files by slug rather than duplicating content.

export const CONTENT = {
  meta: {
    name: "Ahmed Hinedy",
    role: "Product Frontend Engineer",
    location: "Alexandria, Egypt",
    url: "https://hinedy.vercel.app",
  },

  nav: {
    label: "About · Work · How I decide · Writing · Lab · Contact",
    // Plain menu labels. Section headings and anchor ids stay as they are — see PORTFOLIO.md §3.
    items: [
      { href: "/#position", label: "About" },
      { href: "/#evidence", label: "Work" },
      { href: "/#decisions", label: "How I decide" },
      { href: "/blog", label: "Writing" },
      { href: "/#lab", label: "Lab" },
      { href: "/#contact", label: "Contact" },
    ],
    // Annotation motif intentionally NOT used here — see PORTFOLIO.md §4.
  },

  hero: {
    // Rendered in the hero as "00 / HERO — spec sheet v2"; also the 00 entry
    // of the section rail (PORTFOLIO.md §3).
    sectionLabel: "00 / HERO",
    headline: "Software gets complicated long before it gets big.",
    sub: "I design interfaces around constraints, tradeoffs, and the people who have to maintain them.",
    // Full layout/motion/portrait spec: PORTFOLIO.md §11.
    // Portrait asset: ascii-portrait.ts (ASCII_PORTRAIT export).
    portraitAnnotation: "// rendered, not photographed",
    // Companion plate caption (§11). Figure caption, NOT the annotation motif.
    // Plate source: hero-plate.ts (HERO_PLATE_SOURCE / drawHeroPlateSource).
    plateCaption: "Fig. 02 — Calibration chart, 2-tone Bayer 4×4",
    metadata: [
      { label: "DOCUMENT", value: "Portfolio Specification" },
      { label: "SYSTEMS", value: "Operational • Multi-tenant • Data-heavy" },
      { label: "DOMAINS", value: "Healthcare • Logistics • Marketplace" },
      { label: "EVIDENCE", value: "3 production case studies" },
      { label: "AUTHOR", value: "Ahmed Hinedy" },
    ],
    // Hero index (PORTFOLIO.md §11b): a table of contents built entirely from
    // evidence / writing / lab below. This label is the only string it adds,
    // used as the nav's accessible name (group labels are the section labels).
    indexLabel: "Index",
  },

  position: {
    sectionLabel: "01 / POSITION",
    question: "How do you think?",
    annotation: "manifesto",
    body: [
      "I care less about frameworks than the decisions behind them.",
      "Most frontend problems are ownership, complexity, and changing requirements. The work is keeping a product understandable as it grows.",
      "That's why I spend more time thinking about architecture, state boundaries, constraints, and tradeoffs than collecting libraries.",
      "The taste in small details is part of the work. That's what keeps complex systems from looking complicated.",
    ],
    // Back to 4 lines, matching the original "2-4 sentences" spec (§6). The systems-thinking/
    // commit-insights bridge line was removed entirely, not folded elsewhere — the connection
    // to commit-insights doesn't need to live in Position now that 06/CURRENT WORK exists as
    // its own standalone section with its own framing question ("What's next?"). No dangling
    // reference to clean up elsewhere.
  },

  evidence: {
    sectionLabel: "02 / EVIDENCE",
    question: "Can you prove it?",
    caseStudies: [
      {
        title: "MedX",
        slug: "medx", // page: /work/medx (PORTFOLIO.md §3, §6)
        category: "Production",
        mark: "medx-alt",
        // Cover source: the mark painted on a colour field (CaseCover). Never a screenshot.
        // Field stays light, ink stays deep: luminance carries the two-tone state.
        cover: {
          field: ["#d3eef0", "#5d9fc4"],
          bloom: "rgba(45, 212, 191, 0.55)",
          ink: "#0b2a4a",
          signal: "#d9480f",
        },
        url: "https://medxsvc.com",
        image: "/medx-preview.png",
        owned: "Frontend Engineer",
        decisionSurface: ["Zustand", "React Query", "React Hook Form", "SignalR", "MSAL", "Stripe"],
        thesis:
          "Building healthcare operations software means correctness matters more than elegance.",
        context:
          "MedX is a multi-role healthcare operations platform coordinating medical service orders between providers, patients, and administrators. It handles onboarding, scheduling, escrow-style payments, claims/remits, notifications, and real-time operational workflows in a fast-changing environment.",
        theProblem: [
          "The platform needed a configurable service builder letting healthcare practices define their own service types, pricing, intake forms, and conditional workflow logic at runtime, plus strict role-based access across every protected operational area, layered on top of a legacy frontend that had accumulated inconsistent patterns under rapidly changing requirements.",
          "Requirements themselves were refined collaboratively with stakeholders rather than handed down as a fixed spec, which meant frontend decisions doubled as part of the requirements-definition process, not just its implementation.",
        ],
        whyThisWasDifficult:
          'The service builder needed real runtime "if-this-then-that" logic, so I built a custom formula and rules engine supporting variable bindings, nCalc-compatible operators, and live expression testing. The UI had to interpret configuration as behavior, not just render static forms. That had to work alongside RBAC-gated workflows, long-lived authenticated sessions, and live SignalR updates synchronized against Stripe-powered escrow payments, without disrupting a system already handling real financial and medical operations.',
        whatWeChanged: [
          "Organized the frontend around feature domains to isolate workflow-heavy business logic, implemented layered state management (Zustand, React Context, React Hook Form, React Query), and built a centralized auth/network layer handling token refresh, retry flows, and cross-tab synchronization.",
          "The service configuration wizard (question types, conditions, rule actions, JSON schema migration) became the backbone the rest of the platform built on. Several workstreams branched off it in parallel. I planned and coordinated that workload across five developers by task type and dependency, so parallel branches stayed mergeable.",
          "We improved performance with route-level code splitting and lazy loading. react-pdf, xlsx, and Microsoft's auth SDK now load only on the screens that use them: export/reporting, the spreadsheet tool, and sign-in. Main bundle dropped from 1.4 MB to 777 kB, about 49.5% off the original baseline. Unused-JS roughly halved on every page we measured, from about 2.4 MiB to 1.5 MiB. First Contentful Paint went from 0.7 s to 0.5 s, and Speed Index from 5.6 s to 3.0 s.",
        ],
        tradeoffs: {
          annotation: "// tradeoff: one centralized network layer over per-feature handling",
          detail:
            "Invested in a single centralized auth/network layer rather than letting each feature handle its own token refresh and retry logic. More upfront architecture work in exchange for not duplicating fragile synchronization logic across a dozen different screens.",
        },
        whatIdDoDifferently:
          "Push for the feature-domain organization earlier. Some of the legacy inconsistency I inherited could have been avoided if domain boundaries had been established before the codebase grew past a certain size.",
      },
      {
        title: "Revixir",
        slug: "revixir", // page: /work/revixir
        category: "Discontinued",
        mark: "revixir-alt",
        cover: {
          field: ["#ece4f7", "#9a80c6"],
          bloom: "rgba(236, 72, 153, 0.45)",
          ink: "#25123f",
          signal: "#d6336c",
        },
        image: "/revixir-preview.png",
        owned: "Frontend Engineer",
        decisionSurface: ["Next.js 14", "Zod", "Framer Motion", "RBAC (420+ permissions)"],
        thesis: "Fast iteration only works when the architecture expects change.",
        context:
          "Revixir is a multi-tenant healthcare credentialing platform for organizations managing provider verification, onboarding, compliance, and administration, supporting three application contexts: a central admin portal, tenant-specific client environments, and impersonation sessions for support operations.",
        theProblem:
          "The platform needed subdomain-based tenant isolation, JWT auth with middleware-level token rotation and impersonation handling, and a granular RBAC system (420+ permissions) governing what every user could see and do across three distinct application contexts.",
        whyThisWasDifficult:
          "Navigation, layouts, and permissions all needed to change at runtime depending on whether someone was in the admin portal, a tenant environment, or an impersonation session. Credentialing records carried large amounts of operational and compliance data that had to stay usable rather than overwhelming, and requirements kept evolving in parallel with backend contract changes.",
        whatWeChanged: [
          "Built the frontend on Next.js 14 App Router with middleware-level tenant resolution and auth, implemented the 420+ permission RBAC system, and built reusable infrastructure (form layouts, modal flows, toast notifications, loading skeletons, permission-aware rendering) used across onboarding, provider management, and entity administration instead of building each module in isolation.",
          "Used Zod-based schema validation with React Hook Form so validation logic lived with the form, where users see errors before the API rejects them.",
        ],
        tradeoffs: {
          annotation: "// tradeoff: shared infrastructure over shipping isolated pages",
          detail:
            "Spent time building reusable form, modal, and table infrastructure instead of shipping each workflow as its own isolated page. Slower to the first module, faster for every module after it, since onboarding, provider management, and entity administration all reused the same underlying patterns.",
        },
        whatIdDoDifferently:
          "Document the tenant-resolution and impersonation-session logic earlier. It's the part of the system where getting it wrong is easy and expensive, and it deserved a written reference sooner than it got one.",
      },
      {
        title: "SupplyTech",
        slug: "supplytech", // page: /work/supplytech
        category: "MVP",
        mark: "supplytech-alt",
        cover: {
          field: ["#f5ecd3", "#c4a256"],
          bloom: "rgba(47, 158, 68, 0.45)",
          ink: "#1d2a1b",
          signal: "#e8590c",
        },
        url: "https://supplytechsyg.com/",
        image: "/supplytech-preview.png",
        // RESOLVED: this was a freelance engagement with a team of three developers with
        // intersecting responsibilities — "Lead Frontend Engineer" overstates solo ownership,
        // plain "Frontend Developer" undersells the architecture work documented below. Using
        // the literal external title, with team context now stated explicitly in theProblem.
        owned: "Frontend Developer",
        decisionSurface: ["Next.js", "Zustand", "Radix UI", "TanStack Table"],
        thesis: "Marketplace products become operational products faster than people expect.",
        context:
          "SupplyTech is a logistics and warehouse operations platform supporting warehouse discovery, onboarding, operational management, and future booking infrastructure for warehouse providers and clients.",
        theProblem:
          "The platform needed multi-role dashboards, warehouse onboarding, and operational tooling built during the MVP and product-definition stage, as a freelance engagement with a three-person dev team and intersecting responsibilities, while product direction and stakeholder requirements were still actively changing.",
        whyThisWasDifficult:
          "Every architectural choice had to earn its complexity in a greenfield codebase with evolving requirements, balancing reusable component architecture against the risk of over-engineering before the product direction had settled, while still supporting role-based rendering, localization (Arabic and English), and data-heavy operational views across desktop and mobile.",
        whatWeChanged:
          "Built on Next.js and TypeScript with Zustand for state, Radix UI and TanStack Table for the component layer, and React Hook Form for forms. Implemented JWT authentication with protected routes and persistent sessions, SSR for public-facing SEO pages, and reusable UI primitives shared across onboarding, warehouse management, and admin tooling.",
        tradeoffs: {
          annotation: "// tradeoff: reusable primitives over one-off screens",
          detail:
            "Built shared component primitives (tables, forms, loading states) even at MVP stage rather than one-off screens per workflow. Slightly more setup cost early, but it meant new operational views could be assembled instead of rebuilt as requirements kept shifting.",
        },
        whatIdDoDifferently:
          "Instrument usage earlier. We decided what to build on stakeholder intuition rather than discovery-flow data, because analytics weren't wired in from day one.",
      },
    ],
  },

  decisions: {
    sectionLabel: "03 / HOW I DECIDE",
    question: "What principles repeat across projects?",
    // Epigraph: the single thesis every row in this table exists to support. Render prominently
    // above the table — this is the strongest, most quotable line in the whole content set on
    // purpose, per Ahmed's own framing: "if I only want a visitor to remember three ideas after
    // leaving my portfolio, I'd make them these" — the other two are the Performance and
    // Architecture row statements below, not separate content.
    epigraph: "Every technical decision buys something, and taxes something else.",
    // Rendered as a table, not a list — see PORTFOLIO.md §12.
    // Each row now has THREE parts, not one: category (mono label), statement (the headline
    // claim), and explanation (1-2 sentences of reasoning). State also carries an optional
    // `note` for a current-tooling preference that's secondary to the principle itself.
    // evidenceRefs (array) links to caseStudy titles in `evidence.caseStudies` — only set where
    // the case study text genuinely substantiates the claim. Do not add a ref without checking
    // the actual case study content first (§12 explains why).
    // Order is now AUTHORIAL, set directly by Ahmed — not weight-derived like the previous
    // version. `weight` (0-5) is still tracked per row and still drives continuous visual
    // weight in the table (statement type size/boldness), but it no longer determines row
    // position. See PORTFOLIO.md §12 for the weight scoring rationale, now decoupled from order.
    items: [
      {
        category: "Performance",
        statement: "Measure, then change.",
        explanation:
          "Performance work starts with evidence. Profile before you tune, and every change should move a metric.",
        evidenceRefs: ["MedX"],
        weight: 5,
      },
      {
        category: "Architecture",
        statement: "Architecture should absorb change.",
        explanation:
          "I design for the next likely future, so the system can evolve without being rewritten.",
        evidenceRefs: ["Revixir", "SupplyTech"],
        weight: 5,
      },
      {
        category: "Product",
        statement: "I'd rather validate the business case than build the feature that assumes it.",
        explanation:
          "Shipping the wrong feature efficiently is still wasted effort. The constraint worth solving first is whether the problem actually exists.",
        evidenceRefs: ["SupplyTech"],
        weight: 4.5,
      },
      {
        category: "Requirements",
        statement: "Ambiguous requirements are the design input.",
        explanation:
          "Most product work begins with uncertainty. The job is to expose assumptions, reduce ambiguity, and turn vague requirements into decisions.",
        evidenceRefs: ["MedX"],
        weight: 3.5,
      },
      {
        category: "Teams",
        statement: "Map the dependencies before splitting the work.",
        explanation:
          "Parallel development succeeds when ownership and system boundaries are clear. Good planning prevents merge conflicts long before Git ever sees them.",
        evidenceRefs: ["MedX"],
        weight: 4.5,
      },
      {
        category: "State",
        statement: "State belongs where it naturally changes.",
        explanation:
          "Local interaction state and remote server state have different lifecycles. I separate them before introducing a larger abstraction.",
        note: "Current preference: Zustand for client state, React Query for server state.",
        evidenceRefs: ["MedX"],
        weight: 4,
      },
      {
        category: "Code",
        statement: "Obvious beats clever.",
        explanation:
          "Code should be easier to understand six months from now than it was to write today. Readability compounds in long-lived systems.",
        evidenceRefs: ["MedX"],
        weight: 4,
      },
      {
        category: "APIs",
        statement: "Cross-cutting concerns should have one home.",
        explanation:
          "Authentication, retries, token refresh, and error handling belong in shared infrastructure.",
        evidenceRefs: ["MedX"],
        weight: 4.5,
      },
      {
        category: "Components",
        statement: "Design for change before reuse.",
        explanation:
          "Reusable components are the result of recurring problems. I prefer small, adaptable building blocks over premature abstraction.",
        evidenceRefs: ["Revixir", "MedX"],
        weight: 4,
      },
      {
        category: "Forms",
        statement: "Validation belongs where users make mistakes.",
        explanation:
          "The best validation prevents errors before they become requests. Backend validation remains the source of truth, but good UX catches problems earlier.",
        evidenceRefs: ["Revixir"],
        weight: 5,
      },
    ],
    // Requirements and Product remain the only two non-technical rows, capped at two — same
    // discipline as before, just renamed (Product was "Scope", same evidence, tightened wording).
    // Teams (was "Team") evidenced two ways: Ahmed's own account of coordinating 5 devs on
    // MedX's service wizard refactor, AND independently by the commit-history structure —
    // MEDX-1090 had three dependent tickets branching off it in parallel.
    // Rows scale visual weight continuously by `weight` (0-5), not a binary linked/unlinked
    // toggle. Rows also get a hover annotation callout ("// evidence: {evidenceRefs.join(', ')}")
    // and navigate to the first referenced case study's page (/work/{slug}#what-we-changed),
    // which highlights that case study's "What We Changed" block on arrival — PORTFOLIO.md §12.
  },

  signal: {
    sectionLabel: "04 / SIGNAL",
    question: "Did other people notice?",
    quotes: [
      {
        name: "Simon Dobretsov",
        // RESOLVED: both titles are real — CEO of AHS (the company) and CTO of MedX (the
        // product/project). AHS as a company is no longer active; MedX remains in production.
        // Using the project-context title since this quote sits alongside the MedX case study.
        provenance: "MedX — CTO",
        quote:
          "Ahmed was a critical member of a UI/UX design team for a major project being developed from the ground up in the healthcare space. His technical contributions were notable and his ability to work on a highly-dynamic and evolving project and team were even more noteworthy. Developers that produce good technical work and can function in a team environment with pressure from ever-changing client requirements are hard to find, and you will not go wrong with selecting Ahmed for any of your front end project needs. He produces timely and high quality work even in a higher pressure and time constrained environment.",
      },
      {
        name: "Eliezer Valenzuela",
        provenance: "SophyTech — software engineer",
        quote:
          "Ahmed is extremely knowledgeable rising talent. He has very good communication as well as UI/UX knowledge. He went above and beyond to deliver the task on time. Would highly recommend him and hire him again for any upcoming projects. I wish him best of luck for his future endeavors.",
      },
      {
        name: "Jack Rayan",
        provenance: "freelance client",
        quote:
          "I had a very good experience working with Ahmed, overall very professional, great communicator and fast!",
      },
    ],
    // Note: quote length/truncation for card display is a UI decision, not a content decision —
    // full text preserved here, truncate in component if needed.
  },

  writing: {
    sectionLabel: "05 / WRITING",
    question: "Can you articulate your reasoning?",
    note: "Content unchanged — restyle presentation only to match the spec-sheet system (PORTFOLIO.md §6).",
    // `related` closes each post with one case study or Lab item (PORTFOLIO.md \u00a76, 05 / WRITING).
    // `ref` is that item's `title`, same convention as decisions.evidenceRefs. `why` is one
    // line in Ahmed's voice: only claim what both the post and the case/Lab text support.
    // The "Next post" row is derived from publishedAt order, not stored here.
    posts: [
      {
        slug: "best-practices",
        title: "The Hidden Cost of \u201cBest Practices\u201d in Frontend Systems",
        publishedAt: "2026-01-27",
        summary: "Why practices tuned for code review often break under real product change",
        related: {
          kind: "lab",
          ref: "codebase-guardrails",
          why: "Same habit, different target. The post says keep renegotiating your practices; this skill goes looking for the decision that keeps letting a bug back in.",
        },
      },
      {
        slug: "bundle",
        title: "How We Cut Our React App's Bundle Size in Half",
        publishedAt: "2025-02-20",
        summary:
          "How we cut a React app's bundle from 1.54MB gzipped roughly in half: code-splitting, lazy loading, and dependency audits that actually moved the needle.",
        related: {
          kind: "case",
          ref: "MedX",
          why: "This is the MedX work. Same 49.5% cut, same react-pdf and xlsx pulled off the main bundle.",
        },
      },
      {
        slug: "cookies",
        title: "HTTP Cookies Demystified: A Web Developer's Guide",
        publishedAt: "2024-09-08",
        summary:
          "A practical guide to HTTP cookies: how Set-Cookie and Cookie headers work, the security attributes that matter, and when to reach for localStorage instead.",
        related: {
          kind: "case",
          ref: "Revixir",
          why: "The post is the browser half of auth. Revixir is where I built the other half: JWT rotation and impersonation sessions in Next.js middleware.",
        },
      },
    ],
  },

  lab: {
    sectionLabel: "06 / LAB",
    question: "What are you exploring now?",
    items: [
      {
        title: "commit-insights",
        description:
          "Studying how repositories evolve over time to surface architectural change and ownership boundaries conventional metrics miss.",
        meta: [
          { label: "artifact", value: "commit-insights" },
          { label: "category", value: "engineering research" },
          { label: "state", value: "active" },
        ],
        url: "https://github.com/hinedy/commit-insights",
        npmUrl: "https://www.npmjs.com/package/commit-insights",
      },
      {
        title: "image-wave-reveal",
        description:
          "Exploring how subtle interaction can communicate depth without overwhelming the interface. Built with React Three Fiber and later featured on 21st.dev.",
        meta: [
          { label: "artifact", value: "image-wave-reveal" },
          { label: "category", value: "interaction experiment" },
          { label: "state", value: "published" },
        ],
        url: "https://github.com/hinedy/image-wave-reveal",
        demoUrl: "https://image-wave-reveal.vercel.app/",
        showcaseUrl: "https://21st.dev/@hinedy/components/reveal-wave-image",
      },
      {
        title: "codebase-guardrails",
        description:
          "When a bug keeps coming back, fix the decision that allows it, not the bug. This skill turns that habit into an audit an agent can run, tested on six open-source repos and graded independently.",
        meta: [
          { label: "artifact", value: "hinedy/skills" },
          { label: "category", value: "agent skill" },
          { label: "state", value: "active · v0.2.0" },
        ],
        url: "https://github.com/hinedy/skills/blob/main/docs/codebase-guardrails/README.md",
        showcaseUrl:
          "https://github.com/hinedy/skills/blob/main/docs/codebase-guardrails/sample-audit.md",
        // The sample audit is fictional, so its link text must say "sample".
        showcaseLabel: "Sample audit",
      },
    ],
  },

  contact: {
    sectionLabel: "07 / CONTACT",
    question: "Want to solve another hard problem?",
    line: "If you're building something complex, I'd like to hear about it.",
    email: "ahmedhinedy@gmail.com",
    tel: "+201020790221",
    social: {
      GitHub: "https://github.com/hinedy",
      DEV: "https://dev.to/hinedy",
      LinkedIn: "https://linkedin.com/in/ahmedhinedy",
      Behance: "https://www.behance.net/ahmedhinedy",
    },
  },

  footer: {
    colophon: ["// set in Big Shoulders Display, Inter, Space Mono"],
    // Footer is the one other confirmed placement for the annotation motif — PORTFOLIO.md §4.
    // Nav intentionally excluded.
  },

  microcopy: {
    // Locked replacements — PORTFOLIO.md §8. Use "chosen because..." sparingly (max 2-3x per page).
    stack: "chosen because...",
    role: "owned",
    tech: "decision surface",
    duration: "time invested",
    outcome: "what changed",
  },
} as const;

/** Anchor id for a case study on the index route, e.g. "case-medx". Used by
    the case-study <article> and the ⌘K command menu (PORTFOLIO.md §3). */
export const caseStudyAnchor = (title: string) =>
  `case-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
