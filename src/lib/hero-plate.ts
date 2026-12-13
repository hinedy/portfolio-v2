// Hero companion plate — source image. See PORTFOLIO.md §11.
//
// This is the ONE place the plate's picture comes from. DitherReveal turns it
// into a two-tone Bayer dither (--ink / --paper) and the cursor reveals these
// original colours.
//
// To swap in a real image: put it in /public and set HERO_PLATE_SOURCE to its
// path (e.g. "/plate.jpg"). Same-origin only. The plate is a 3:1 strip and
// crops like object-fit: cover, so a wide image works best. Leave it `null`
// to keep the drawn calibration chart below.
export const HERO_PLATE_SOURCE: string | null = null;

// Drawn source size. Keep in step with the plate's CSS aspect (3:1).
const W = 1200;
const H = 400;

/**
 * Draws the default source: an abstract calibration chart — a graded disc
 * with contour rings, an off-axis slab, colour bars and a grey step wedge on
 * a gridded sheet. Built for luminance contrast first (the dither only sees
 * grey), colour second (the cursor only reveals colour). Deterministic.
 * Client-only: call it from an effect, never during render.
 */
export function drawHeroPlateSource(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;

  // Sheet: warm off-white with a faint engineering grid.
  g.fillStyle = "#f1ebde";
  g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(40, 50, 70, 0.2)";
  g.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) {
    g.beginPath();
    g.moveTo(x + 0.5, 0);
    g.lineTo(x + 0.5, H);
    g.stroke();
  }
  for (let y = 0; y <= H; y += 40) {
    g.beginPath();
    g.moveTo(0, y + 0.5);
    g.lineTo(W, y + 0.5);
    g.stroke();
  }

  // Graded disc: bright core falling off to deep violet at the rim.
  const cx = 290;
  const cy = 200;
  const r = 168;
  const disc = g.createRadialGradient(cx - 55, cy - 60, 8, cx, cy, r);
  disc.addColorStop(0, "#fff3b0");
  disc.addColorStop(0.25, "#ffc145");
  disc.addColorStop(0.55, "#f0563a");
  disc.addColorStop(0.8, "#b0246b");
  disc.addColorStop(1, "#2b1055");
  g.fillStyle = disc;
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.fill();

  // Contour rings, clipped to the disc.
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.clip();
  g.strokeStyle = "rgba(20, 10, 40, 0.45)";
  g.lineWidth = 3;
  for (let i = 1; i <= 6; i++) {
    g.beginPath();
    g.arc(cx - 55 + i * 9, cy - 60 + i * 10, i * 28, 0, Math.PI * 2);
    g.stroke();
  }
  g.restore();

  // Off-axis cool slab crossing the disc: mid-dark teal.
  g.save();
  g.translate(150, 330);
  g.rotate(-0.38);
  const slab = g.createLinearGradient(0, 0, 420, 0);
  slab.addColorStop(0, "#0b3c5d");
  slab.addColorStop(1, "#1fa39a");
  g.fillStyle = slab;
  g.fillRect(-40, -28, 460, 56);
  g.restore();

  // Small dark counterweight disc.
  g.fillStyle = "#13294b";
  g.beginPath();
  g.arc(70, 70, 34, 0, Math.PI * 2);
  g.fill();

  // Colour bars + grey step wedge, framed, on the right half.
  const x0 = 560;
  const x1 = W - 60;
  const span = x1 - x0;
  const bars = [
    "#fbf8ef",
    "#ffd23f",
    "#3bceac",
    "#0ead69",
    "#ee4266",
    "#9b5de5",
    "#3a0ca3",
    "#111114",
  ];
  const barTop = 80;
  const barH = 150;
  const bw = span / bars.length;
  bars.forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(x0 + i * bw, barTop, bw + 1, barH);
  });
  const steps = 12;
  const sw = span / steps;
  const wedgeTop = barTop + barH + 10;
  const wedgeH = 80;
  for (let i = 0; i < steps; i++) {
    const v = Math.round((i / (steps - 1)) * 255);
    g.fillStyle = `rgb(${v}, ${v}, ${v})`;
    g.fillRect(x0 + i * sw, wedgeTop, sw + 1, wedgeH);
  }
  g.strokeStyle = "#1b1b1f";
  g.lineWidth = 3;
  g.strokeRect(x0, barTop, span, wedgeTop + wedgeH - barTop);

  // Registration marks.
  g.lineWidth = 2;
  const mark = (x: number, y: number) => {
    g.beginPath();
    g.moveTo(x - 14, y);
    g.lineTo(x + 14, y);
    g.moveTo(x, y - 14);
    g.lineTo(x, y + 14);
    g.stroke();
    g.beginPath();
    g.arc(x, y, 8, 0, Math.PI * 2);
    g.stroke();
  };
  mark(x0, 40);
  mark(x1, 40);
  mark(x1, H - 40);

  return c;
}
