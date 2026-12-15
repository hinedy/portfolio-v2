import { useEffect, useState } from "react";
import { DitherReveal } from "@/components/DitherReveal";
import type { MarkKey } from "@/components/marks";

/* CaseCover — the two-tone plate for each case study.

   Two variants, both painted here:
   - "mark": the wide plate on the case page, the case's mark on its field.
   - "sketch": the small plate on the home card, a schematic of the product
     itself (a dashboard for MedX, a permissions grid for Revixir, a
     warehouse map for SupplyTech) in the same field and inks.


   The source image is never a screenshot. It's painted here, on a canvas,
   from two things only: the case study's mark geometry (ported 1:1 from
   src/components/marks/*, which use currentColor + Tailwind classes and so
   can't be rasterised as-is) and a per-client colour field from content.ts.

   Luminance does the work in the dithered state: the field stays light
   (dithers to mostly --paper), the mark is deep (dithers to solid --ink).
   That holds in both themes because DitherReveal resolves --ink/--paper
   live. Hue only shows up under the hover flashlight. */

export type CoverField = {
  /** Gradient stops for the field, light to mid. */
  field: readonly [string, string];
  /** One soft bloom laid over the field. */
  bloom: string;
  /** The mark's body colour. Keep it deep. */
  ink: string;
  /** The mark's one highlighted element. */
  signal: string;
};

const W = 1200;
const H = 500;
// The sketch variant is 4:3.
const SW = 800;
const SH = 600;

function paintField(ctx: CanvasRenderingContext2D, f: CoverField, W: number, H: number) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, f.field[0]);
  g.addColorStop(1, f.field[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const r = ctx.createRadialGradient(W * 0.2, H * 0.85, 0, W * 0.2, H * 0.85, H * 1.1);
  r.addColorStop(0, f.bloom);
  r.addColorStop(1, "transparent");
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);

  // Hairline grid, the spec-sheet underlay.
  ctx.strokeStyle = f.ink;
  ctx.globalAlpha = 0.18;
  ctx.lineWidth = 2;
  for (let x = 50; x < W; x += 100) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 50; y < H; y += 100) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

/* Mark geometry, in the marks' own 64-unit viewBox. */

function medx(ctx: CanvasRenderingContext2D, f: CoverField) {
  const hub = [28, 32] as const;
  const sats = [
    [12, 14, 3.5],
    [52, 18, 3],
    [18, 52, 2.5],
    [50, 48, 3.5],
  ] as const;
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = 1;
  for (const [x, y] of sats) {
    ctx.beginPath();
    ctx.moveTo(hub[0], hub[1]);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  const dot = (x: number, y: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(hub[0], hub[1], 7, f.ink);
  sats.forEach(([x, y, r], i) => dot(x, y, r, i === 1 ? f.signal : f.ink));
}

function revixir(ctx: CanvasRenderingContext2D, f: CoverField) {
  const rows = 11;
  const top = 8;
  const bottom = 56;
  const step = (bottom - top) / (rows - 1);
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = 1;
  for (let i = 0; i < rows; i++) {
    const y = top + i * step;
    ctx.beginPath();
    ctx.moveTo(6, y);
    ctx.lineTo(58, y);
    ctx.stroke();
  }
  ctx.strokeStyle = f.signal;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(40, top - 2);
  ctx.lineTo(40, bottom + 2);
  ctx.stroke();
}

function supplytech(ctx: CanvasRenderingContext2D, f: CoverField) {
  const step = 3;
  const leftCenters = [12, 26, 38, 52];
  const rightCenter = 32;
  const commitX = 44;
  const half = 2.2;
  const centersAt = (x: number) => {
    if (x >= commitX) return [rightCenter];
    const t = Math.min(1, Math.max(0, (x - 6) / (commitX - 6)));
    const e = Math.pow(t, 1.8);
    return leftCenters.map((c) => c + (rightCenter - c) * e);
  };
  ctx.fillStyle = f.ink;
  for (let x = 4; x <= 60; x += step) {
    if (Math.abs(x - commitX) < step) continue;
    const centers = centersAt(x);
    for (let y = 4; y <= 60; y += step) {
      if (!centers.some((c) => Math.abs(y - c) <= half)) continue;
      ctx.beginPath();
      ctx.arc(x, y, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = f.signal;
  ctx.beginPath();
  ctx.arc(commitX, rightCenter, 2.4, 0, Math.PI * 2);
  ctx.fill();
}

const MARK_PAINTERS: Record<MarkKey, (ctx: CanvasRenderingContext2D, f: CoverField) => void> = {
  "medx-alt": medx,
  "revixir-alt": revixir,
  "supplytech-alt": supplytech,
};

function paintCover(mark: MarkKey, f: CoverField) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  paintField(ctx, f, W, H);
  // Mark sits right of centre, so a 16:9 crop on mobile still holds it.
  const size = H * 0.78;
  const scale = size / 64;
  ctx.save();
  ctx.translate(W * 0.62 - size / 2, (H - size) / 2);
  ctx.scale(scale, scale);
  ctx.lineCap = "butt";
  MARK_PAINTERS[mark](ctx, f);
  ctx.restore();
  return canvas;
}

/* Sketches: a product schematic in an app window. Strokes stay thick and the
   ink stays deep, so the dither keeps them solid at card size. */

type Ctx = CanvasRenderingContext2D;

function bar(ctx: Ctx, x: number, y: number, w: number, h: number, c: string, a = 1) {
  ctx.globalAlpha = a;
  ctx.fillStyle = c;
  ctx.fillRect(x, y, w, h);
  ctx.globalAlpha = 1;
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, c: string, lw = 8) {
  ctx.strokeStyle = c;
  ctx.lineWidth = lw;
  ctx.strokeRect(x + lw / 2, y + lw / 2, w - lw, h - lw);
}

/** Window chrome and sidebar; returns the content area. */
function appWindow(ctx: Ctx, f: CoverField) {
  const x = 70, y = 70, w = SW - 140, h = SH - 140;
  bar(ctx, x, y, w, h, "#ffffff", 0.35);
  box(ctx, x, y, w, h, f.ink, 10);
  bar(ctx, x, y, w, 44, f.ink);
  for (let i = 0; i < 3; i++) bar(ctx, x + 22 + i * 26, y + 16, 12, 12, "#ffffff", 0.9);
  // Sidebar
  bar(ctx, x + 10, y + 44, 120, h - 54, f.ink, 0.14);
  for (let i = 0; i < 5; i++) bar(ctx, x + 32, y + 80 + i * 44, i === 0 ? 76 : 60, 12, f.ink, i === 0 ? 1 : 0.6);
  return { x: x + 160, y: y + 74, w: w - 190, h: h - 104 };
}

function sketchMedx(ctx: Ctx, f: CoverField) {
  const a = appWindow(ctx, f);
  // Three figures
  const tw = (a.w - 40) / 3;
  for (let i = 0; i < 3; i++) {
    const tx = a.x + i * (tw + 20);
    box(ctx, tx, a.y, tw, 100, f.ink, 8);
    bar(ctx, tx + 20, a.y + 24, tw * 0.55, 22, f.ink);
    bar(ctx, tx + 20, a.y + 62, tw * 0.35, 10, f.ink, 0.5);
  }
  // Schedule rows with live status dots
  for (let i = 0; i < 4; i++) {
    const ry = a.y + 136 + i * 58;
    ctx.fillStyle = i === 1 ? f.signal : f.ink;
    ctx.beginPath();
    ctx.arc(a.x + 14, ry + 14, 12, 0, Math.PI * 2);
    ctx.fill();
    bar(ctx, a.x + 44, ry + 8, a.w * (0.42 - i * 0.04), 14, f.ink, 0.85);
    box(ctx, a.x + a.w - 110, ry, 110, 30, f.ink, 6);
  }
}

function sketchRevixir(ctx: Ctx, f: CoverField) {
  const a = appWindow(ctx, f);
  const cols = 7;
  const rows = 6;
  const cell = Math.min((a.w - 120) / cols, (a.h - 40) / rows);
  const gx = a.x + 120;
  // Column heads and row labels
  for (let c = 0; c < cols; c++) bar(ctx, gx + c * cell + cell * 0.2, a.y, cell * 0.6, 10, f.ink, 0.6);
  for (let r = 0; r < rows; r++) bar(ctx, a.x, a.y + 34 + r * cell + cell * 0.35, 90 - (r % 3) * 14, 12, f.ink, 0.8);
  // Permission checks: one column, the role being edited, in signal
  const pattern = [0b1101101, 0b1001111, 0b1111001, 0b0101101, 0b1100111, 0b1011011];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cx = gx + c * cell + cell * 0.18;
      const cy = a.y + 34 + r * cell + cell * 0.18;
      const s = cell * 0.64;
      const hot = c === 4;
      const on = (pattern[r] >> c) & 1;
      if (on) bar(ctx, cx, cy, s, s, hot ? f.signal : f.ink);
      else box(ctx, cx, cy, s, s, hot ? f.signal : f.ink, 6);
    }
  }
}

function sketchSupplytech(ctx: Ctx, f: CoverField) {
  const a = appWindow(ctx, f);
  // Warehouse blocks on a map
  const blocks: [number, number, number, number][] = [
    [0.02, 0.05, 0.22, 0.28], [0.3, 0.0, 0.18, 0.2], [0.56, 0.08, 0.26, 0.24],
    [0.06, 0.52, 0.18, 0.3], [0.34, 0.4, 0.2, 0.22], [0.62, 0.5, 0.3, 0.34],
  ];
  blocks.forEach(([bx, by, bw, bh], i) => {
    const x = a.x + bx * a.w, y = a.y + by * a.h, w = bw * a.w, h = bh * a.h;
    if (i === 5) bar(ctx, x, y, w, h, f.signal);
    else box(ctx, x, y, w, h, f.ink, 8);
  });
  // Route from the first warehouse to the booked one
  ctx.strokeStyle = f.ink;
  ctx.lineWidth = 8;
  ctx.setLineDash([16, 14]);
  ctx.beginPath();
  ctx.moveTo(a.x + 0.13 * a.w, a.y + 0.33 * a.h);
  ctx.lineTo(a.x + 0.13 * a.w, a.y + 0.46 * a.h);
  ctx.lineTo(a.x + 0.62 * a.w, a.y + 0.46 * a.h);
  ctx.lineTo(a.x + 0.62 * a.w, a.y + 0.5 * a.h);
  ctx.stroke();
  ctx.setLineDash([]);
}

const SKETCH_PAINTERS: Record<MarkKey, (ctx: Ctx, f: CoverField) => void> = {
  "medx-alt": sketchMedx,
  "revixir-alt": sketchRevixir,
  "supplytech-alt": sketchSupplytech,
};

function paintSketch(mark: MarkKey, f: CoverField) {
  const canvas = document.createElement("canvas");
  canvas.width = SW;
  canvas.height = SH;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  paintField(ctx, f, SW, SH);
  SKETCH_PAINTERS[mark](ctx, f);
  return canvas;
}

export type CoverVariant = "mark" | "sketch";

const PAINTED: Record<CoverVariant, WeakMap<CoverField, HTMLCanvasElement>> = {
  mark: new WeakMap(),
  sketch: new WeakMap(),
};

export function CaseCover({
  mark,
  cover,
  className,
  revealed = false,
  variant = "mark",
}: {
  mark: MarkKey;
  cover: CoverField;
  /** "mark" for the wide case-page plate, "sketch" for the small home-card plate. */
  variant?: CoverVariant;
  className?: string;
  /** Show the faint colour reveal without hover. */
  revealed?: boolean;
}) {
  // Painted once on the client. SSR (and the first client render) get an
  // empty paper plate of the same size, so nothing shifts on hydrate.
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    // Cached per cover so a re-run (StrictMode, remount) hands DitherReveal
    // the same canvas instead of a new src, which would rebuild its GL context.
    const cache = PAINTED[variant];
    let painted = cache.get(cover);
    if (!painted) {
      painted = (variant === "sketch" ? paintSketch(mark, cover) : paintCover(mark, cover)) ?? undefined;
      if (painted) cache.set(cover, painted);
    }
    setCanvas(painted ?? null);
  }, [mark, cover, variant]);

  return (
    <div className={`bg-paper ${className ?? ""}`}>
      {canvas && (
        <DitherReveal
          src={canvas}
          alt=""
          className="h-full w-full"
          revealed={revealed}
          interactive={!revealed}
        />
      )}
    </div>
  );
}
