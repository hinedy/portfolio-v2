import { useEffect, useState } from "react";

/** Global shortcut: ⌘K / Ctrl+K toggles; "/" opens unless the user is typing. */
export function useCommandMenuHotkey(setOpen: (fn: (open: boolean) => boolean) => void) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.isComposing) return;
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
        return;
      }
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (
        t &&
        (t.isContentEditable ||
          t.closest("input, textarea, select, [contenteditable=''], [contenteditable='true']"))
      )
        return;
      e.preventDefault();
      setOpen(() => true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);
}

/** "⌘K" on Apple platforms, "Ctrl K" elsewhere. SSR renders ⌘K. */
export function useShortcutLabel() {
  const [label, setLabel] = useState("⌘K");
  useEffect(() => {
    const p =
      (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
        ?.platform ?? navigator.platform;
    if (!/mac|iphone|ipad|ipod/i.test(p)) setLabel("Ctrl K");
  }, []);
  return label;
}
