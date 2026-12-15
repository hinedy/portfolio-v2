// Generates the mask for the `section-grain` utility in src/styles.css
// (PORTFOLIO.md, section labels): a Bayer 4x4 ordered-dither ramp that starts
// at 5/16 coverage and fades to 0 over 120 cells, as a tiny SVG data URI.
//
// Usage: node scripts/generate-section-grain.mjs
// Paste the printed url(...) into `mask-image` in the section-grain utility.
// The build does not run this; the CSS holds the output.

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];
const W = 128; // cells wide (the ramp ends at END, the rest is empty)
const H = 4; // one Bayer period tall; the mask repeats vertically
const START = 5; // coverage at the left edge, in sixteenths
const END = 120; // cell where coverage reaches 0

let d = "";
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const level = Math.max(0, Math.ceil(START * (1 - x / END)));
    if (BAYER[y][x % 4] < level) d += `M${x} ${y}h1v1h-1z`;
  }
}

console.log(
  `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='${W}' height='${H}' viewBox='0 0 ${W} ${H}' shape-rendering='crispEdges'%3E%3Cpath d='${d}'/%3E%3C/svg%3E")`,
);
