import { useNavigate } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { CONTENT } from "@/lib/content";
import { caseStudyPath } from "@/lib/case-studies";

/* ⌘K command menu — a terminal-style index over the site, built on the
   WAI-ARIA combobox + listbox pattern. Every string comes from CONTENT.
   No transitions, no idle animation: the caret is a static block. */

type Command = {
  id: string;
  group: string;
  label: string;
  /** Right-hand mono hint: path, date, host. */
  hint: string;
  /** Extra text matched by the filter but not shown. */
  keywords: string;
  run:
    | { kind: "route"; to: string; hash?: string }
    | { kind: "external"; url: string }
    | { kind: "copy"; text: string };
};

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
const titleCase = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();

function route(href: string): Command["run"] {
  const [path, hash] = href.split("#");
  return { kind: "route", to: path || "/", hash };
}

function buildCommands(): Command[] {
  const { nav, evidence, writing, lab, contact } = CONTENT;
  const labLabel = titleCase(lab.sectionLabel.split(" / ")[1] ?? "Lab");

  // Sections in IA order (PORTFOLIO.md §3): nav items, with Lab slotted
  // before Contact. Signal stays scroll-only, as in the nav.
  const navItems: { label: string; href: string }[] = nav.items.map((item) => ({
    label: item.label,
    href: item.href,
  }));
  const contactIdx = navItems.findIndex((i) => i.href === "/#contact");
  navItems.splice(contactIdx < 0 ? navItems.length : contactIdx, 0, {
    label: labLabel,
    href: "/#lab",
  });

  const sections: Command[] = navItems.map((item) => ({
    id: `section-${item.href}`,
    group: "Sections",
    label: item.label,
    hint: item.href.replace(/^\/(?=#)/, ""),
    keywords: item.href,
    run: route(item.href),
  }));

  const cases: Command[] = evidence.caseStudies.map((cs) => ({
    id: `case-${cs.title}`,
    group: "Case studies",
    label: cs.title,
    hint: cs.category.toLowerCase(),
    keywords: [cs.thesis, ...cs.decisionSurface].join(" "),
    run: { kind: "route", to: caseStudyPath(cs) },
  }));

  const posts: Command[] = writing.posts.map((p) => ({
    id: `post-${p.slug}`,
    group: "Writing",
    label: p.title,
    hint: p.publishedAt.replace(/-/g, "."),
    keywords: p.slug,
    run: { kind: "route", to: `/blog/${p.slug}` },
  }));

  const labItems: Command[] = lab.items.map((item) => ({
    id: `lab-${item.title}`,
    group: labLabel,
    label: item.title,
    hint: `${host(item.url)} ↗`,
    keywords: item.meta.map((m) => m.value).join(" "),
    run: { kind: "external", url: item.url },
  }));

  const actions: Command[] = [
    {
      id: "copy-email",
      group: "Actions",
      label: "Copy email",
      hint: contact.email,
      keywords: "mail contact",
      run: { kind: "copy", text: contact.email },
    },
    ...Object.entries(contact.social).map(([name, url]): Command => ({
      id: `social-${name}`,
      group: "Actions",
      label: `Open ${name}`,
      hint: `${host(url)} ↗`,
      keywords: "social profile",
      run: { kind: "external", url },
    })),
  ];

  return [...sections, ...cases, ...posts, ...labItems, ...actions];
}

/** 0 = no match. Substring hits on the label beat keyword hits beat a loose
    in-order character match, so "cook" ranks the cookies post first. */
function score(cmd: Command, q: string): number {
  if (!q) return 1;
  const label = cmd.label.toLowerCase();
  const idx = label.indexOf(q);
  if (idx === 0) return 100;
  if (idx > 0) return /[\s\-/.]/.test(label[idx - 1]) ? 80 : 60;
  if (`${cmd.group} ${cmd.hint} ${cmd.keywords}`.toLowerCase().includes(q)) return 40;
  // Fuzzy: every query character appears in order; tighter spans score higher.
  let from = 0;
  let first = -1;
  for (const ch of q) {
    if (ch === " ") continue;
    const at = label.indexOf(ch, from);
    if (at < 0) return 0;
    if (first < 0) first = at;
    from = at + 1;
  }
  // Reject scattered matches: the span may exceed the query by a few chars only.
  const slack = from - first - q.replace(/ /g, "").length;
  return slack > 4 ? 0 : 30 - slack;
}

type Group = { name: string; items: Command[] };

function filter(commands: Command[], query: string): Group[] {
  const q = query.trim().toLowerCase();
  const groups = new Map<string, { items: { cmd: Command; s: number }[]; best: number }>();
  commands.forEach((cmd) => {
    const s = score(cmd, q);
    if (s <= 0) return;
    const g = groups.get(cmd.group) ?? { items: [], best: 0 };
    g.items.push({ cmd, s });
    g.best = Math.max(g.best, s);
    groups.set(cmd.group, g);
  });
  const list = [...groups.entries()].map(([name, g]) => ({
    name,
    best: g.best,
    items: (q ? [...g.items].sort((a, b) => b.s - a.s) : g.items).map((x) => x.cmd),
  }));
  // Without a query keep IA order; with one, the best-matching group leads.
  if (q) list.sort((a, b) => b.best - a.best);
  return list.map(({ name, items }) => ({ name, items }));
}

const FOCUSABLE = 'input, button, [href], [tabindex]:not([tabindex="-1"])';

/** Mount only while open, so state resets on every open. */
export function CommandMenu({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate();
  const commands = useMemo(buildCommands, []);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const [caret, setCaret] = useState<{ pos: number; scroll: number } | null>({
    pos: 0,
    scroll: 0,
  });
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const uid = useId();
  const titleId = `${uid}-title`;
  const listId = `${uid}-list`;
  const statusId = `${uid}-status`;
  const optionId = (i: number) => `${uid}-opt-${i}`;

  const groups = useMemo(() => filter(commands, query), [commands, query]);
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const activeIdx = flat.length ? Math.min(active, flat.length - 1) : -1;

  // Mount/unmount lifecycle: lock scroll, restore focus on close.
  useEffect(() => {
    const returnTo = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();

    const body = document.body;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    const gutter = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = "hidden";
    if (gutter > 0) body.style.paddingRight = `${gutter}px`;
    return () => {
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      if (returnTo && document.contains(returnTo)) returnTo.focus({ preventScroll: true });
    };
  }, []);

  // Keep the active option visible while arrowing through a long list.
  useEffect(() => {
    if (activeIdx < 0) return;
    document.getElementById(optionId(activeIdx))?.scrollIntoView({ block: "nearest" });
    // optionId is derived from uid, which is stable.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx]);

  const syncCaret = useCallback(() => {
    const el = inputRef.current;
    if (!el) return;
    const { selectionStart: s, selectionEnd: e } = el;
    setCaret(
      s === null || s !== e || document.activeElement !== el
        ? null
        : { pos: s, scroll: el.scrollLeft },
    );
  }, []);

  const runCommand = useCallback(
    (cmd: Command) => {
      const run = cmd.run;
      if (run.kind === "copy") {
        void navigator.clipboard?.writeText(run.text).then(
          () => setCopied(cmd.id),
          () => setCopied(null),
        );
        return; // stay open so the confirmation is visible
      }
      onClose();
      if (run.kind === "external") {
        window.open(run.url, "_blank", "noopener,noreferrer");
      } else {
        void navigate({ to: run.to, hash: run.hash });
      }
    },
    [navigate, onClose],
  );

  const onKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "Escape") {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === "Tab") {
      // Focus trap: cycle between the prompt and the close control.
      const nodes = Array.from(dialogRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
      if (!nodes.length) return;
      const i = nodes.indexOf(document.activeElement as HTMLElement);
      const next = e.shiftKey ? (i <= 0 ? nodes.length - 1 : i - 1) : (i + 1) % nodes.length;
      e.preventDefault();
      nodes[next].focus();
      return;
    }
    if (e.target !== inputRef.current || !flat.length) return;
    const last = flat.length - 1;
    if (e.key === "ArrowDown" || (e.ctrlKey && e.key === "n")) {
      e.preventDefault();
      setActive(activeIdx >= last ? 0 : activeIdx + 1);
    } else if (e.key === "ArrowUp" || (e.ctrlKey && e.key === "p")) {
      e.preventDefault();
      setActive(activeIdx <= 0 ? last : activeIdx - 1);
    } else if (e.key === "Home" && e.ctrlKey) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === "End" && e.ctrlKey) {
      e.preventDefault();
      setActive(last);
    } else if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (activeIdx >= 0) runCommand(flat[activeIdx]);
    }
  };

  let index = -1;
  const status = flat.length
    ? `${flat.length} result${flat.length === 1 ? "" : "s"}`
    : `no match for "${query.trim()}"`;

  return (
    <div
      className="fixed inset-0 z-[60] bg-background/85 px-4 pt-[12vh] md:pt-[16vh]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="mx-auto flex max-h-[min(560px,72vh)] w-full max-w-2xl flex-col border border-ink bg-background text-ink"
      >
        <div className="flex items-baseline justify-between border-b border-rule px-4 py-2">
          <h2 id={titleId} className="section-label">
            Index / {CONTENT.meta.name}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command menu"
            className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground hover:text-accent focus-visible:text-accent focus-visible:outline-none"
          >
            [ esc ]
          </button>
        </div>

        <label className="flex items-center gap-3 border-b border-rule px-4 py-3 font-mono text-[15px]">
          <span aria-hidden="true" className="text-accent select-none">
            &gt;
          </span>
          <span className="relative min-w-0 flex-1">
            {caret && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 my-auto h-[1.25em] w-[1ch] bg-accent"
                style={{ left: `calc(${caret.pos}ch - ${caret.scroll}px)` }}
              />
            )}
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-autocomplete="list"
              aria-activedescendant={activeIdx >= 0 ? optionId(activeIdx) : undefined}
              aria-describedby={statusId}
              aria-label="Search sections, case studies, posts, and actions"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={64}
              placeholder="jump to…"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
                setCopied(null);
              }}
              onSelect={syncCaret}
              onKeyUp={syncCaret}
              onFocus={syncCaret}
              onBlur={() => setCaret(null)}
              className="relative w-full bg-transparent font-mono tracking-normal text-ink caret-transparent outline-none placeholder:text-muted-foreground"
            />
          </span>
        </label>

        <ul
          id={listId}
          role="listbox"
          aria-label="Results"
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-2"
        >
          {groups.map((g) => {
            const gid = `${uid}-g-${g.name.replace(/\W+/g, "-")}`;
            return (
              <li key={g.name} role="presentation">
                <div id={gid} role="presentation" className="section-label px-4 pb-1 pt-3">
                  {g.name}
                </div>
                <ul role="group" aria-labelledby={gid}>
                  {g.items.map((cmd) => {
                    index += 1;
                    const i = index;
                    const isActive = i === activeIdx;
                    const hint = copied === cmd.id ? "copied" : cmd.hint;
                    return (
                      <li
                        key={cmd.id}
                        id={optionId(i)}
                        role="option"
                        aria-selected={isActive}
                        onMouseMove={() => {
                          if (!isActive) setActive(i);
                        }}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => runCommand(cmd)}
                        className={
                          "grid cursor-pointer grid-cols-[1ch_minmax(0,1fr)_auto] items-baseline gap-x-3 px-4 py-1.5 font-mono text-[13px] " +
                          (isActive ? "bg-paper text-ink" : "text-ink/80")
                        }
                      >
                        <span aria-hidden="true" className="text-accent">
                          {isActive ? ">" : ""}
                        </span>
                        <span className="truncate">{cmd.label}</span>
                        <span
                          className={
                            "max-w-[24ch] truncate text-[11px] uppercase tracking-wider " +
                            (copied === cmd.id ? "text-accent" : "text-muted-foreground")
                          }
                        >
                          {hint}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>

        <div className="flex items-baseline justify-between gap-4 border-t border-rule px-4 py-2 font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          <span id={statusId} role="status" aria-live="polite" className="truncate normal-case">
            {copied ? `copied ${CONTENT.contact.email}` : status}
          </span>
          <span aria-hidden="true" className="hidden shrink-0 sm:inline">
            ↑↓ move · ↵ open · esc close
          </span>
        </div>
      </div>
    </div>
  );
}
