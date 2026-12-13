import { useEffect, useState } from "react";
import { DitherReveal } from "@/components/DitherReveal";
import type { MarkKey } from "@/components/marks";

/* CaseCover — the two-tone plate above each case-study thesis.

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

function paintField(ctx: CanvasRenderingContext2D, f: CoverField) {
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
  paintField(ctx, f);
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

const PAINTED = new WeakMap<CoverField, HTMLCanvasElement>();

export function CaseCover({
  mark,
  cover,
  className,
  revealed = false,
}: {
  mark: MarkKey;
  cover: CoverField;
  className?: string;
  /** Full colour, no hover needed (the case page: "full colour on open"). */
  revealed?: boolean;
}) {
  // Painted once on the client. SSR (and the first client render) get an
  // empty paper plate of the same size, so nothing shifts on hydrate.
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);
  useEffect(() => {
    // Cached per cover so a re-run (StrictMode, remount) hands DitherReveal
    // the same canvas instead of a new src, which would rebuild its GL context.
    let painted = PAINTED.get(cover);
    if (!painted) {
      painted = paintCover(mark, cover) ?? undefined;
      if (painted) PAINTED.set(cover, painted);
    }
    setCanvas(painted ?? null);
  }, [mark, cover]);

  return (
    <div className={`bg-paper ${className ?? ""}`}>
      {canvas && (
        <DitherReveal
          src={canvas}
          alt=""
          className="h-full w-full"
          revealRadius={0.3}
          revealed={revealed}
          interactive={!revealed}
        />
      )}
    </div>
  );
}
