/** Stickers that look torn out of paper: a ragged edge with the white paper core showing, and a soft shadow. */
type Pt = [number, number];

function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const f = (n: number) => +n.toFixed(1);
const poly = (pts: Pt[]) => pts.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

/** Walk the outline and push every point in or out a little along its normal: a hand tear, never a straight cut. */
function tear(pts: Pt[], amp: number[], seed: number): Pt[] {
  const r = rng(seed);
  return pts.map(([x, y], i) => {
    const [px, py] = pts[(i - 1 + pts.length) % pts.length];
    const [nx, ny] = pts[(i + 1) % pts.length];
    const len = Math.hypot(nx - px, ny - py) || 1;
    const k = (r() - 0.5) * 2 * amp[i];
    return [x + (-(ny - py) / len) * k, y + ((nx - px) / len) * k];
  });
}

function sample(corners: Pt[], step = 2.5): Pt[] {
  const out: Pt[] = [];
  corners.forEach(([x1, y1], i) => {
    const [x2, y2] = corners[(i + 1) % corners.length];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / step));
    for (let j = 0; j < n; j++) out.push([x1 + ((x2 - x1) * j) / n, y1 + ((y2 - y1) * j) / n]);
  });
  return out;
}

/** Torn sheet from an outline: core layer (white fibres) a bit wider, then the paper, then what is drawn on it. */
function sheet(outline: Pt[], ampOf: (i: number) => number, seed: number, paper: string, inside = ''): string {
  const amp = outline.map((_, i) => ampOf(i));
  const core = tear(outline, amp.map((a) => a * 1.4 + 0.6), seed + 1);
  const top = tear(outline, amp, seed);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100">` +
    `<defs><filter id="d" x="-10%" y="-10%" width="130%" height="130%"><feDropShadow dx="1.2" dy="1.8" stdDeviation="1.4" flood-color="#000" flood-opacity="0.32"/></filter>` +
    `<clipPath id="c"><polygon points="${poly(top)}"/></clipPath></defs>` +
    `<g filter="url(#d)"><polygon points="${poly(core)}" fill="#FBF8F1"/></g>` +
    `<polygon points="${poly(top)}" fill="${paper}"/>` +
    `<g clip-path="url(#c)">${inside}</g></svg>`
  );
}

/** A rectangle scrap; torn on the sides named in `torn` (t r b l), clean-cut elsewhere. */
function scrap(x: number, y: number, w: number, h: number, rot: number, torn: string, seed: number, paper: string, inside = '') {
  const corners: Pt[] = [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const sides = ['t', 'r', 'b', 'l'];
  const pts: Pt[] = [];
  const side: string[] = [];
  corners.forEach(([x1, y1], i) => {
    const [x2, y2] = corners[(i + 1) % 4];
    const n = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / 2.5));
    for (let j = 0; j < n; j++) {
      pts.push([x1 + ((x2 - x1) * j) / n, y1 + ((y2 - y1) * j) / n]);
      side.push(sides[i]);
    }
  });
  const a = (rot * Math.PI) / 180;
  const turn = ([px, py]: Pt): Pt => [50 + (px - 50) * Math.cos(a) - (py - 50) * Math.sin(a), 50 + (px - 50) * Math.sin(a) + (py - 50) * Math.cos(a)];
  return sheet(pts.map(turn), (i) => (torn.includes(side[i]) ? 2.4 : 0.25), seed, paper, `<g transform="rotate(${rot} 50 50)">${inside}</g>`);
}

const lines = (y0: number, y1: number, gap: number, x0: number, x1: number, stroke: string, w = 0.8) =>
  Array.from({ length: Math.floor((y1 - y0) / gap) + 1 }, (_, i) => `<line x1="${x0}" y1="${y0 + i * gap}" x2="${x1}" y2="${y0 + i * gap}" stroke="${stroke}" stroke-width="${w}"/>`).join('');




const TORN_PAPERS: Array<[string, string]> = [
  ['#FFFFFF', lines(8, 100, 7, 0, 100, '#BFDBFE')],
  ['#FDE68A', ''],
  ['#C8A27A', ''],
  ['#FBCFE8', ''],
  ['#D9F99D', ''],
  ['#EFEBE1', ''],
  ['#BAE6FD', ''],
];
const TORN_SIDES = ['tb', 'rl', 'trbl', 'b', 'tr', 'bl'];

/** A doodle sticker (its own full svg) drawn on a torn scrap; paper, tilt and torn sides vary by index. */
export function tornDoodle(doodle: string, i: number): string {
  const [paper, ruled] = TORN_PAPERS[i % TORN_PAPERS.length];
  const rot = ((i * 37) % 15) - 7;
  const inner = doodle.replace(/ width="100" height="100"/, ' x="15" y="15" width="70" height="70"');
  return scrap(13, 13, 74, 74, rot, TORN_SIDES[i % TORN_SIDES.length], 101 + i * 13, paper, ruled + `<g transform="rotate(${-rot} 50 50)">${inner}</g>`);
}
