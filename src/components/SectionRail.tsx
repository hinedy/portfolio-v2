import { useEffect, useState } from "react";

/* Section rail — the 00–07 section numbers pinned to the left gutter of the
   home page (PORTFOLIO.md §3). Active section comes from an
   IntersectionObserver watching a thin band across the viewport, so there is
   no scroll listener and no layout reads on scroll. Only rendered at ≥1536px
   (Tailwind `2xl`): below that the gutter is too narrow to keep the rail
   clear of the content and its halftone bands. It sits 72px left of the
   content column's edge, leaving about 44px of clear space. */

export type RailSection = {
  /** DOM id of the section on the page. */
  id: string;
  /** Section label from CONTENT, shaped "NN / NAME". */
  label: string;
};

function splitLabel(label: string) {
  const [num, ...rest] = label.split(" / ");
  return { num: num.trim(), name: rest.join(" / ").trim() };
}

export function SectionRail({ sections }: { sections: readonly RailSection[] }) {
  const [active, setActive] = useState<string>(sections[0]?.id ?? "");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const els = sections
      .map((s) => document.getElementById(s.id))
      .filter((el): el is HTMLElement => el !== null);
    if (els.length === 0) return;

    // A 1px-tall band at ~40% of the viewport: whichever section crosses it
    // is "where you are". Sections are contiguous, so at most one (rarely two
    // at a boundary) intersects at once.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-40% 0px -60% 0px", threshold: 0 },
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav
      aria-label="Sections"
      className="hidden 2xl:block fixed z-40 top-1/2 -translate-y-1/2 left-[calc((100vw-1440px)/2-2rem)]"
    >
      <ol className="flex flex-col gap-3 font-mono text-[11px] tracking-wider uppercase">
        {sections.map((s) => {
          const { num, name } = splitLabel(s.label);
          const isActive = s.id === active;
          return (
            <li key={s.id} className="relative">
              <a
                href={`#${s.id}`}
                aria-current={isActive ? "location" : undefined}
                className={
                  "group flex items-center gap-1.5 py-0.5 outline-none focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-accent motion-safe:transition-colors " +
                  (isActive
                    ? "text-accent"
                    : "text-muted-foreground hover:text-ink focus-visible:text-ink")
                }
              >
                <span
                  aria-hidden="true"
                  className={
                    "block h-px w-2 bg-current motion-safe:transition-opacity " +
                    (isActive ? "opacity-100" : "opacity-0")
                  }
                />
                <span>{num}</span>
                <span className="pointer-events-none absolute left-full top-1/2 ml-2 -translate-y-1/2 whitespace-nowrap border border-rule bg-background px-1.5 py-0.5 text-ink opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 motion-safe:transition-opacity">
                  {name}
                </span>
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
