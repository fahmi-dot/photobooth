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

function heart(): Pt[] {
  return Array.from({ length: 90 }, (_, i) => {
    const t = (i / 90) * Math.PI * 2;
    return [50 + 2.3 * 16 * Math.sin(t) ** 3, 47 - 2.3 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))];
  });
}

function star(): Pt[] {
  const c: Pt[] = Array.from({ length: 10 }, (_, i) => {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 ? 19 : 44;
    return [50 + Math.cos(a) * r, 53 + Math.sin(a) * r];
  });
  return sample(c, 2.5);
}

const INK = '#161614';
const smile = `<g fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"><path d="M38 44 L38 50"/><path d="M62 44 L62 50"/><path d="M34 60 C42 72 58 72 66 60"/></g>`;
const textBars = (y0: number, n: number) =>
  Array.from({ length: n }, (_, i) => `<rect x="${i % 2 ? 54 : 16}" y="${y0 + Math.floor(i / 2) * 6}" width="30" height="2.6" fill="#8A857A"/>`).join('');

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

export const PAPER_ART: Record<string, string> = {
  'paper-heart': sheet(heart(), () => 1.8, 11, '#F9A8D4'),
  'paper-star': sheet(star(), () => 1.6, 23, '#FDE047'),
  'paper-note': scrap(10, 24, 80, 52, -5, 'tb', 37, '#FFFFFF', lines(32, 76, 7, 0, 100, '#93C5FD') + `<line x1="22" y1="0" x2="22" y2="100" stroke="#F87171" stroke-width="1"/>`),
  'paper-kraft': scrap(14, 16, 72, 68, 6, 'trbl', 41, '#C8A27A', smile),
  'paper-news': scrap(8, 20, 84, 60, -3, 'rbl', 53, '#EFEBE1', `<rect x="16" y="27" width="68" height="6" fill="#3B3A36"/>` + textBars(39, 12)),
  'paper-grid': scrap(16, 14, 68, 72, 4, 'tr', 67, '#FFFFFF', lines(0, 100, 5, 0, 100, '#BFDBFE', 0.6) + `<g transform="rotate(90 50 50)">${lines(0, 100, 5, 0, 100, '#BFDBFE', 0.6)}</g>`),
  'paper-sticky': scrap(18, 18, 64, 64, -7, 'b', 79, '#FDE68A', `<rect x="0" y="0" width="100" height="26" fill="#FCD34D" opacity="0.55"/>`),
};
