// Generates the per-post artwork and share cards. Run after adding or retitling a post:
//
//   node scripts/generate-post-art.mjs
//
// For every content/posts/*.mdx it writes:
//   public/post-art/{slug}.png  full-colour source (portrait), fed to <DitherReveal> on the site
//   public/og/{slug}.png        1200x630 share card: title + the same art, Bayer-dithered,
//                               encoded as a 1-bit PNG with exactly two palette entries
//
// Deterministic: the art is seeded from the slug, so re-running produces identical files.
// No dependencies beyond node:zlib and @vercel/og (already used by /api/og) for the title text.

import { readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync, inflateSync } from "node:zlib";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createElement as h } from "react";
import { ImageResponse } from "@vercel/og";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const POSTS_DIR = join(ROOT, "content", "posts");
const ART_DIR = join(ROOT, "public", "post-art");
const OG_DIR = join(ROOT, "public", "og");

// Card geometry. The art panel is the same portrait crop the post page shows.
const OG_W = 1200;
const OG_H = 630;
const PANEL_W = 456;
const PANEL_X = OG_W - PANEL_W;
const SOURCE_SCALE = 2; // source PNG = panel size x2, for crisp colour on hi-dpi hover
const OG_CELL = 3; // dither cell in px; share cards get downscaled, 1px cells turn grey

// ---------------------------------------------------------------------------
// Colour: OKLCH -> sRGB (same maths as CSS Color 4)

function oklch(L, C, H) {
  const hr = (H * Math.PI) / 180;
  const a = C * Math.cos(hr);
  const b = C * Math.sin(hr);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const lin = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
  return lin.map((x) => {
    const c = Math.min(1, Math.max(0, x));
    return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
  });
}

const to255 = (rgb) => rgb.map((c) => Math.round(c * 255));
const hex = (rgb) =>
  "#" +
  to255(rgb)
    .map((c) => c.toString(16).padStart(2, "0"))
    .join("");

// The two tones, from src/styles.css (light theme): --ink on --paper.
const INK = oklch(0.185, 0.012, 60);
const PAPER = oklch(0.955, 0.012, 85);

// ---------------------------------------------------------------------------
// Seeded randomness

function hashString(str) {
  let x = 2166136261;
  for (let i = 0; i < str.length; i++) {
    x ^= str.charCodeAt(i);
    x = Math.imul(x, 16777619);
  }
  return x >>> 0;
}

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// A tiny RGB float raster

function raster(w, h) {
  return { w, h, data: new Float32Array(w * h * 3) };
}

function set(r, x, y, rgb) {
  const i = (y * r.w + x) * 3;
  r.data[i] = rgb[0];
  r.data[i + 1] = rgb[1];
  r.data[i + 2] = rgb[2];
}

function fillFn(r, fn) {
  for (let y = 0; y < r.h; y++) for (let x = 0; x < r.w; x++) set(r, x, y, fn(x, y));
}

// Rotated rectangle, centred at (cx, cy), half-extents (hw, hh).
function rect(r, cx, cy, hw, hh, angle, rgb) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const ext = Math.ceil(Math.hypot(hw, hh));
  for (let y = Math.max(0, Math.floor(cy - ext)); y < Math.min(r.h, cy + ext); y++) {
    for (let x = Math.max(0, Math.floor(cx - ext)); x < Math.min(r.w, cx + ext); x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const u = dx * cos + dy * sin;
      const v = -dx * sin + dy * cos;
      if (Math.abs(u) <= hw && Math.abs(v) <= hh) set(r, x, y, rgb);
    }
  }
}

function circle(r, cx, cy, rad, rgb) {
  for (let y = Math.max(0, Math.floor(cy - rad)); y < Math.min(r.h, cy + rad); y++) {
    for (let x = Math.max(0, Math.floor(cx - rad)); x < Math.min(r.w, cx + rad); x++) {
      if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= rad * rad) set(r, x, y, rgb);
    }
  }
}

// ---------------------------------------------------------------------------
// Compositions. Each one is drawn in panel-relative units, so the same art comes
// out at any resolution. Lightness carries the structure (that is all the dither
// sees); hue and chroma are what the hover flashlight reveals.

// best-practices: "Best practices age". A tidy grid at the top that drifts,
// tilts and loses its colour further down the panel.
function artBestPractices(r, rand) {
  const { w, h } = r;
  fillFn(r, (_, y) => oklch(0.93 - 0.05 * (y / h), 0.025, 85));
  const cols = 5;
  const cell = w / cols;
  const rows = Math.ceil(h / cell);
  const baseHue = 20 + rand() * 40;
  for (let row = 0; row < rows; row++) {
    const age = row / (rows - 1); // 0 fresh .. 1 aged
    for (let col = 0; col < cols; col++) {
      const cx = (col + 0.5) * cell + (rand() - 0.5) * cell * 0.55 * age * age;
      const cy = (row + 0.5) * cell + (rand() - 0.5) * cell * 0.35 * age * age;
      const angle = (rand() - 0.5) * 0.9 * age * age;
      const size = cell * (0.4 - 0.12 * age * rand());
      const checker = (row + col) % 2 === 0;
      const L = checker ? 0.32 + 0.2 * age : 0.55 + 0.15 * age;
      const C = 0.17 * (1 - 0.75 * age);
      const H = baseHue + col * 55 + row * 8;
      rect(r, cx, cy, size, size, angle, oklch(L, C, H));
    }
  }
}

// bundle: "cut in half". A treemap of chunks; the top half is the shipped bundle
// (dense, saturated), the bottom half is what got split off (pale, lazy).
function artBundle(r, rand) {
  const { w, h } = r;
  const s = w / PANEL_W;
  fillFn(r, () => oklch(0.24, 0.02, 60));
  const gap = 4 * s;
  const leaves = [];
  const split = (x, y, rw, rh, depth, hue) => {
    if (depth === 0 || (rw < 40 * s && rh < 40 * s)) {
      leaves.push({ x, y, rw, rh, hue });
      return;
    }
    const t = 0.3 + rand() * 0.4;
    const nextHue = (k) => (depth > 4 ? hue + k * (60 + rand() * 60) : hue + (rand() - 0.5) * 30);
    if (rw > rh) {
      split(x, y, rw * t, rh, depth - 1, nextHue(0));
      split(x + rw * t, y, rw * (1 - t), rh, depth - 1, nextHue(1));
    } else {
      split(x, y, rw, rh * t, depth - 1, nextHue(0));
      split(x, y + rh * t, rw, rh * (1 - t), depth - 1, nextHue(1));
    }
  };
  const half = h / 2;
  const baseHue = 200 + rand() * 60;
  split(0, 0, w, half, 7, baseHue); // shipped
  const shipped = leaves.length;
  split(0, half, w, h - half, 3, baseHue + 120); // split off: fewer, larger chunks
  leaves.forEach((leaf, i) => {
    const lazy = i >= shipped;
    const L = lazy ? 0.86 + rand() * 0.07 : 0.38 + rand() * 0.3;
    const C = lazy ? 0.05 : 0.16;
    rect(
      r,
      leaf.x + leaf.rw / 2,
      leaf.y + leaf.rh / 2,
      Math.max(0, leaf.rw / 2 - gap / 2),
      Math.max(0, leaf.rh / 2 - gap / 2),
      0,
      oklch(L, C, leaf.hue),
    );
  });
  // the cut: a paper-light seam across the middle
  rect(r, w / 2, half, w, 5 * s, 0, oklch(0.97, 0.01, 85));
}

// cookies: a bitten cookie, crumbs trailing off. Cool background so the warm
// cookie separates in colour as well as lightness.
function artCookies(r, rand) {
  const { w, h } = r;
  const cx = w * 0.62;
  const cy = h * 0.6;
  const rad = w * 0.52;
  const bites = [
    [cx - rad * 0.78, cy - rad * 0.55, rad * 0.3],
    [cx - rad * 0.95, cy - rad * 0.15, rad * 0.24],
    [cx - rad * 0.55, cy - rad * 0.88, rad * 0.22],
  ];
  const chips = Array.from({ length: 16 }, () => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * rad * 0.85;
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d, rad * (0.05 + rand() * 0.05)];
  });
  const inBite = (x, y) => bites.some(([bx, by, br]) => (x - bx) ** 2 + (y - by) ** 2 < br * br);
  fillFn(r, (x, y) => {
    const d = Math.hypot(x - cx, y - cy);
    if (d < rad && !inBite(x, y)) {
      for (const [kx, ky, kr] of chips) {
        const n = 1 + 0.25 * Math.sin(Math.atan2(y - ky, x - kx) * 3 + kx);
        if (Math.hypot(x - kx, y - ky) < kr * n) return oklch(0.3, 0.07, 40);
      }
      const t = d / rad;
      return oklch(0.8 - 0.28 * t * t, 0.13, 70 - 15 * t);
    }
    return oklch(0.92 - 0.12 * (y / h), 0.06, 250);
  });
  // crumbs, trailing up and left from the bite
  for (let i = 0; i < 46; i++) {
    const t = rand();
    const x = cx - rad * (0.9 + t * 0.9) + (rand() - 0.5) * w * 0.35;
    const y = cy - rad * (0.6 + t * 0.7) + (rand() - 0.5) * h * 0.25;
    circle(r, x, y, w * (0.004 + (1 - t) * rand() * 0.022), oklch(0.55 + rand() * 0.2, 0.12, 65));
  }
}

const ART = {
  "best-practices": artBestPractices,
  bundle: artBundle,
  cookies: artCookies,
};

function paintArt(slug, w, h) {
  const r = raster(w, h);
  (ART[slug] ?? artBestPractices)(r, mulberry32(hashString(slug)));
  return r;
}

// ---------------------------------------------------------------------------
// Bayer 4x4, matching the DitherReveal shader: on = t <= luma601 + (threshold - 0.5)

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

function ditherBit(rgb, x, y, cell) {
  const gray = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
  const bx = Math.floor(x / cell) % 4;
  const by = Math.floor(y / cell) % 4;
  return BAYER[bx + by * 4] / 16 <= gray ? 1 : 0; // 1 = light (paper)
}

// ---------------------------------------------------------------------------
// Minimal PNG encode / decode (node:zlib only)

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function png({ width, height, colorType, bitDepth, rows, palette }) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = bitDepth;
  ihdr[9] = colorType;
  const parts = [
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
  ];
  if (palette) parts.push(chunk("PLTE", Buffer.from(palette.flat())));
  parts.push(chunk("IDAT", deflateSync(rows, { level: 9 })));
  parts.push(chunk("IEND", Buffer.alloc(0)));
  return Buffer.concat(parts);
}

const paeth = (a, b, c) => {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
};

// 8-bit RGB, Paeth-filtered (the art is mostly flat fields, this packs well)
function encodeRgb(r) {
  const stride = r.w * 3;
  const raw = Buffer.alloc(stride * r.h);
  for (let i = 0; i < r.w * r.h * 3; i++) raw[i] = Math.round(r.data[i] * 255);
  const rows = Buffer.alloc((stride + 1) * r.h);
  for (let y = 0; y < r.h; y++) {
    const o = y * (stride + 1);
    rows[o] = 4;
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x;
      const a = x >= 3 ? raw[i - 3] : 0;
      const b = y > 0 ? raw[i - stride] : 0;
      const c = x >= 3 && y > 0 ? raw[i - stride - 3] : 0;
      rows[o + 1 + x] = (raw[i] - paeth(a, b, c)) & 0xff;
    }
  }
  return png({ width: r.w, height: r.h, colorType: 2, bitDepth: 8, rows });
}

// 1-bit indexed, palette [ink, paper]: two colours by construction
function encodeTwoTone(bits, w, h) {
  const stride = Math.ceil(w / 8);
  const rows = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (bits[y * w + x]) rows[y * (stride + 1) + 1 + (x >> 3)] |= 0x80 >> (x & 7);
    }
  }
  return png({
    width: w,
    height: h,
    colorType: 3,
    bitDepth: 1,
    rows,
    palette: [to255(INK), to255(PAPER)],
  });
}

// Decodes 8-bit RGB/RGBA non-interlaced PNGs (what @vercel/og emits) to luma 0..1.
function decodeLuma(buf) {
  let pos = 8;
  let width = 0;
  let height = 0;
  let colorType = 0;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === "IHDR") {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      if (data[8] !== 8 || data[12] !== 0) throw new Error("unsupported PNG");
      colorType = data[9];
    } else if (type === "IDAT") idat.push(data);
    pos += 12 + len;
  }
  const bpp = { 2: 3, 6: 4 }[colorType];
  if (!bpp) throw new Error(`unsupported PNG colour type ${colorType}`);
  const raw = inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const v = raw[y * (stride + 1) + 1 + x];
      const a = x >= bpp ? out[y * stride + x - bpp] : 0;
      const b = y > 0 ? out[(y - 1) * stride + x] : 0;
      const c = x >= bpp && y > 0 ? out[(y - 1) * stride + x - bpp] : 0;
      const pred = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filter];
      out[y * stride + x] = (v + pred) & 0xff;
    }
  }
  const luma = new Float32Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const p = i * bpp;
    const alpha = bpp === 4 ? out[p + 3] / 255 : 1;
    const g = (0.299 * out[p] + 0.587 * out[p + 1] + 0.114 * out[p + 2]) / 255;
    luma[i] = g * alpha + (1 - alpha); // composite on white
  }
  return { width, height, luma };
}

// ---------------------------------------------------------------------------
// Title layer: rendered black-on-white by Satori with the site's fonts, then
// thresholded to ink/paper. Layout mirrors src/components/og-card.tsx.

const FONTS = [
  {
    name: "Big Shoulders Display",
    data: readFileSync(join(ROOT, "public/fonts/BigShouldersDisplay-Black.ttf")),
    weight: 900,
    style: "normal",
  },
  {
    name: "Space Mono",
    data: readFileSync(join(ROOT, "public/fonts/SpaceMono-Regular.ttf")),
    weight: 400,
    style: "normal",
  },
];

function formatDate(iso) {
  return iso ? iso.replaceAll("-", ".") : "";
}

async function renderText({ title, publishedAt }) {
  const mono = { fontFamily: "Space Mono", fontSize: 18, color: "#000" };
  const fontSize = title.length > 50 ? 76 : 84;
  const tree = h(
    "div",
    {
      style: {
        width: OG_W,
        height: OG_H,
        backgroundColor: "#fff",
        padding: 64,
        paddingRight: PANEL_W + 56,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
      },
    },
    h(
      "div",
      { style: { display: "flex", flexDirection: "column", gap: 28 } },
      h("span", { style: mono }, `ESSAY / ${formatDate(publishedAt)}`),
      h(
        "h1",
        {
          style: {
            fontFamily: "Big Shoulders Display",
            fontWeight: 900,
            fontSize,
            color: "#000",
            letterSpacing: "-0.02em",
            lineHeight: 0.92,
            margin: 0,
          },
        },
        title,
      ),
    ),
    h(
      "div",
      { style: { display: "flex", alignItems: "center", gap: 14 } },
      h("div", { style: { width: 4, height: 26, backgroundColor: "#000" } }),
      h("span", { style: mono }, "Ahmed Hinedy — Product Frontend Engineer"),
    ),
  );
  const res = new ImageResponse(tree, { width: OG_W, height: OG_H, fonts: FONTS });
  return decodeLuma(Buffer.from(await res.arrayBuffer()));
}

// ---------------------------------------------------------------------------

function frontmatter(raw) {
  const field = (key) => {
    const m = new RegExp(`^${key}\\s*:\\s*(.+)$`, "m").exec(raw);
    if (!m) return "";
    const v = m[1].trim();
    return /^(["']).*\1$/.test(v) ? v.slice(1, -1) : v;
  };
  return { title: field("title"), publishedAt: field("publishedAt") };
}

mkdirSync(ART_DIR, { recursive: true });
mkdirSync(OG_DIR, { recursive: true });
console.log(`palette: ink ${hex(INK)}  paper ${hex(PAPER)}`);

for (const file of readdirSync(POSTS_DIR).filter((f) => f.endsWith(".mdx"))) {
  const slug = file.replace(/\.mdx$/, "");
  const meta = frontmatter(readFileSync(join(POSTS_DIR, file), "utf-8"));

  const source = paintArt(slug, PANEL_W * SOURCE_SCALE, OG_H * SOURCE_SCALE);
  writeFileSync(join(ART_DIR, `${slug}.png`), encodeRgb(source));

  const panel = paintArt(slug, PANEL_W, OG_H);
  const text = await renderText(meta);
  const bits = new Uint8Array(OG_W * OG_H);
  for (let y = 0; y < OG_H; y++) {
    for (let x = 0; x < OG_W; x++) {
      if (x >= PANEL_X) {
        const i = (y * PANEL_W + (x - PANEL_X)) * 3;
        const rgb = [panel.data[i], panel.data[i + 1], panel.data[i + 2]];
        bits[y * OG_W + x] = ditherBit(rgb, x - PANEL_X, y, OG_CELL);
      } else {
        bits[y * OG_W + x] = text.luma[y * OG_W + x] >= 0.5 ? 1 : 0;
      }
    }
  }
  writeFileSync(join(OG_DIR, `${slug}.png`), encodeTwoTone(bits, OG_W, OG_H));
  console.log(`✓ ${slug}: post-art/${slug}.png, og/${slug}.png`);
}
