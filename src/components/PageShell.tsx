import { Link } from "@tanstack/react-router";
import { useCallback, useState, type ReactNode } from "react";
import { MobileNav } from "@/components/MobileNav";
import { CommandMenu } from "@/components/CommandMenu";
import { useCommandMenuHotkey, useShortcutLabel } from "@/lib/command-menu";
import { Annotation } from "@/components/Annotation";
import { CONTENT } from "@/lib/content";

const NAV_ITEMS = CONTENT.nav.items;

function DesktopNav() {
  return (
    <nav className="hidden lg:flex lg:col-span-3 justify-end gap-4 font-mono text-[11px] tracking-wider uppercase whitespace-nowrap">
      {NAV_ITEMS.map((item) => {
        const [path, hash] = item.href.split("#");
        return (
          <Link
            key={item.href}
            to={path || "/"}
            hash={hash}
            className="hover:text-accent transition-colors"
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

function TopBar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const shortcut = useShortcutLabel();
  const toggleCommand = useCallback((fn: (open: boolean) => boolean) => {
    setCommandOpen((o) => {
      const next = fn(o);
      if (next) setMenuOpen(false);
      return next;
    });
  }, []);
  const closeCommand = useCallback(() => setCommandOpen(false), []);
  useCommandMenuHotkey(toggleCommand);
  return (
    <>
      <div className="sticky top-0 z-50 border-b border-rule bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 h-12">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 grid grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-12 lg:gap-x-6 items-center h-full">
          <Link
            to="/"
            hash="top"
            className="min-w-0 truncate lg:col-span-3 font-mono text-xs tracking-widest uppercase text-ink"
          >
            Ahmed Hinedy
          </Link>
          <div className="hidden lg:flex lg:col-span-6 min-w-0 items-baseline gap-6 font-mono text-[11px] tracking-wider uppercase text-muted-foreground">
            <span className="truncate">{CONTENT.meta.role} · Alexandria, EG</span>
            <button
              type="button"
              onClick={() => toggleCommand(() => true)}
              aria-label={`Open command menu (${shortcut})`}
              aria-haspopup="dialog"
              aria-expanded={commandOpen}
              aria-keyshortcuts="Meta+K Control+K /"
              className="whitespace-nowrap uppercase tracking-widest hover:text-accent transition-colors"
            >
              [ {shortcut} ]
            </button>
          </div>
          <DesktopNav />
          <div className="lg:hidden justify-self-end">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className="font-mono text-[11px] uppercase tracking-widest text-ink hover:text-accent transition-colors"
            >
              [ menu ]
            </button>
          </div>
        </div>
      </div>
      <MobileNav
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        items={NAV_ITEMS.map((it) => ({ label: it.label, href: it.href }))}
      />
      {commandOpen && <CommandMenu onClose={closeCommand} />}
    </>
  );
}

function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-10 grid grid-cols-12 gap-x-6 gap-y-6 items-end">
        <div className="col-span-12 md:col-span-6 space-y-2">
          {CONTENT.footer.colophon.map((line) => (
            <div key={line}>
              <Annotation>{line}</Annotation>
            </div>
          ))}
          <div>
            <Annotation>// last shipped {year}</Annotation>
          </div>
        </div>
        <div className="col-span-12 md:col-span-6 md:text-right font-mono text-[11px] uppercase tracking-widest text-muted-foreground">
          © {year} Ahmed Hinedy · Alexandria, EG
        </div>
      </div>
    </footer>
  );
}

export function PageShell({
  children,
  railRoom = false,
}: {
  children: ReactNode;
  /** Widen the left margin on laptop screens so the section rail has room (styles.css `.rail-room`). */
  railRoom?: boolean;
}) {
  return (
    <main className={`min-h-screen bg-background text-ink${railRoom ? " rail-room" : ""}`}>
      <TopBar />
      {children}
      <Footer />
    </main>
  );
}
