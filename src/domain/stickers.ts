import type { DoodleId, StickerColor, StickerId } from './types';
import { decorMarkup, type Kind } from './decorArt';
import { PAPER_ART, tornDoodle } from './paperStickers';

export type StickerGroup = 'doodle' | 'torn' | 'paper' | 'retro';

/** art: a finished full-color SVG (paper and retro stickers); those ignore the color choice. */
export type StickerMeta = {
  id: StickerId;
  label: string;
  color: StickerColor;
  shapes: string;
  group: StickerGroup;
  art?: string;
  /** torn: the doodle this paper scrap carries */
  doodle?: DoodleId;
};

export const STICKER_GROUPS: { id: StickerGroup; label: string }[] = [
  { id: 'doodle', label: 'Coretan tangan' },
  { id: 'torn', label: 'Coretan di sobekan kertas' },
  { id: 'paper', label: 'Sobekan kertas' },
  { id: 'retro', label: 'Ilustrasi' },
];

const INK = 'black' as const;
const LIME = 'lime' as const;

// line color + halo color: a white line needs a dark halo to show on light photos.
const PALETTE: Record<StickerColor, [string, string]> = {
  black: ['#161614', '#ECE7DC'],
  white: ['#FFFFFF', '#161614'],
  lime: ['#A3E635', '#161614'],
};

export type InkLayer = { shapes: string; color: StickerColor; width: number };

const n1 = (n: number) => +n.toFixed(1);

// Hand-drawn look: turbulence wobbles every line differently (seed per sticker), and a thin,
// slightly rotated second pass imitates a pen going over the line twice. Outline (halo) sits under
// every line. Wobble and widths scale with the box so a 480px drawing looks like a 100px sticker.
export function doodleSvg(layers: InkLayer[], seed: number, box = { x: 0, y: 0, size: 100 }): string {
  const k = box.size / 100;
  const tilt = ((seed % 5) - 2) * 1.5 || 2;
  const cx = n1(box.x + box.size / 2);
  const cy = n1(box.y + box.size / 2);
  const pass = (pick: (l: InkLayer) => [string, number], extra = '') =>
    layers.map((l) => {
      const [stroke, width] = pick(l);
      return `<g stroke="${stroke}" stroke-width="${n1(width)}"${extra}>${l.shapes}</g>`;
    }).join('');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="${n1(box.x)} ${n1(box.y)} ${n1(box.size)} ${n1(box.size)}">` +
    `<filter id="w" x="-10%" y="-10%" width="120%" height="120%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${+(0.04 / k).toFixed(4)}" numOctaves="2" seed="${seed}" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="${n1(6 * k)}" xChannelSelector="R" yChannelSelector="G"/>` +
    `</filter>` +
    `<g fill="none" stroke-linecap="round" stroke-linejoin="round" filter="url(#w)">` +
    pass((l) => [PALETTE[l.color][1], l.width * 2.2]) +
    pass((l) => [PALETTE[l.color][0], l.width]) +
    pass((l) => [PALETTE[l.color][0], l.width * 0.4], ` opacity="0.85" transform="rotate(${tilt} ${cx} ${cy}) translate(${n1(1.5 * k)} ${n1(-k)})"`) +
    `</g></svg>`
  );
}

const p = (...d: string[]) => d.map((x) => `<path d="${x}"/>`).join('');
const dot = (cx: number, cy: number, r: number) => `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;

const burstRays = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI) / 6;
  const [r1, r2] = i % 2 ? [20, 34] : [18, 44];
  const f = (n: number) => n.toFixed(1);
  return `M${f(50 + r1 * Math.cos(a))} ${f(50 + r1 * Math.sin(a))} L${f(50 + r2 * Math.cos(a))} ${f(50 + r2 * Math.sin(a))}`;
});

const petals = Array.from({ length: 6 }, (_, i) => {
  const a = (i * Math.PI) / 3;
  return dot(+(50 + 23 * Math.cos(a)).toFixed(1), +(50 + 23 * Math.sin(a)).toFixed(1), 13);
}).join('');

const DOODLES: Array<Omit<StickerMeta, 'group' | 'id'> & { id: DoodleId }> = [
  { id: 'circle', label: 'Lingkaran', color: LIME, shapes: p('M50 14 C78 12 90 34 86 56 C82 80 56 90 34 82 C14 74 10 46 24 28 C34 16 52 12 64 18') },
  { id: 'arrow', label: 'Panah', color: INK, shapes: p('M14 78 C30 40 56 30 82 30', 'M68 18 L84 30 L70 44') },
  { id: 'star', label: 'Bintang', color: INK, shapes: p('M50 12 L60 38 L88 39 L66 56 L74 84 L50 68 L26 84 L34 56 L12 39 L40 38 Z') },
  { id: 'heart', label: 'Hati', color: LIME, shapes: p('M50 84 C20 64 10 44 18 30 C26 16 44 18 50 34 C56 18 74 16 82 30 C90 44 80 64 50 84 Z') },
  { id: 'sparkle', label: 'Kilau', color: LIME, shapes: p('M50 10 C53 40 60 47 90 50 C60 53 53 60 50 90 C47 60 40 53 10 50 C40 47 47 40 50 10 Z') },
  { id: 'underline', label: 'Garis Bawah', color: LIME, shapes: p('M10 50 C25 38 35 60 50 48 C65 36 75 58 90 46', 'M16 66 C40 58 62 62 86 58') },
  { id: 'burst', label: 'Ledakan', color: INK, shapes: p(...burstRays) },
  { id: 'smile', label: 'Senyum', color: INK, shapes: dot(50, 50, 36) + p('M38 40 L38 46', 'M62 40 L62 46', 'M34 60 C42 72 58 72 66 60') },
  { id: 'crown', label: 'Mahkota', color: LIME, shapes: p('M16 70 L20 30 L36 50 L50 22 L64 50 L80 30 L84 70 Z', 'M16 82 L84 82') },
  { id: 'bolt', label: 'Petir', color: INK, shapes: p('M56 10 L24 56 L48 56 L42 90 L76 42 L52 42 Z') },
  { id: 'flower', label: 'Bunga', color: INK, shapes: petals + dot(50, 50, 9) },
  { id: 'cloud', label: 'Awan', color: INK, shapes: p('M28 72 C14 72 12 54 26 50 C24 34 44 28 52 40 C58 26 80 30 78 48 C92 50 90 72 74 72 Z') },
  { id: 'swirl', label: 'Spiral', color: LIME, shapes: p('M50 50 C50 44 58 44 58 50 C58 60 42 60 42 50 C42 36 66 36 66 50 C66 68 34 68 34 50 C34 26 78 26 76 52') },
  { id: 'exclaim', label: 'Seru', color: INK, shapes: p('M38 16 L36 62', 'M62 16 L60 62') + dot(35, 80, 3) + dot(59, 80, 3) },
  { id: 'corners', label: 'Sudut', color: LIME, shapes: p('M14 34 L14 14 L34 14', 'M66 14 L86 14 L86 34', 'M86 66 L86 86 L66 86', 'M34 86 L14 86 L14 66') },
  { id: 'zigzag', label: 'Zigzag', color: LIME, shapes: p('M8 50 L20 34 L32 66 L44 34 L56 66 L68 34 L80 66 L92 50') },
  { id: 'eyes', label: 'Mata', color: INK, shapes: p('M10 50 C20 34 40 34 48 50 C40 66 20 66 10 50 Z', 'M52 50 C60 34 80 34 90 50 C80 66 60 66 52 50 Z') + dot(29, 50, 5) + dot(71, 50, 5) },
  { id: 'camera', label: 'Kamera', color: INK, shapes: p('M14 34 L32 34 L38 24 L62 24 L68 34 L86 34 L86 78 L14 78 Z') + dot(50, 55, 14) },
];

const PAPER: Array<[StickerId, string]> = [
  ['paper-heart', 'Sobekan Hati'],
  ['paper-star', 'Sobekan Bintang'],
  ['paper-note', 'Kertas Bergaris'],
  ['paper-kraft', 'Kertas Cokelat'],
  ['paper-news', 'Sobekan Koran'],
  ['paper-grid', 'Kertas Kotak'],
  ['paper-sticky', 'Kertas Tempel'],
];

// same shapes and colors as the floating stickers on Home
const RETRO: Array<[Kind, string, string]> = [
  ['heart', '#F472B6', 'Hati Retro'],
  ['spark', '#A3E635', 'Kilau Retro'],
  ['smiley', '#FDE047', 'Senyum Retro'],
  ['daisy', '#F9A8D4', 'Aster'],
  ['burst', '#FDE047', 'Matahari Retro'],
  ['star', '#FB923C', 'Bintang Retro'],
  ['asterisk', '#A78BFA', 'Asterisk'],
  ['squiggle', '#60A5FA', 'Gelombang'],
];

const retroSvg = (kind: Kind, color: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="-4 -4 112 112">${decorMarkup(kind, color)}</svg>`;

export const STICKERS: StickerMeta[] = [
  ...DOODLES.map((m) => ({ ...m, group: 'doodle' as const })),
  ...DOODLES.map((m) => ({ ...m, id: `torn-${m.id}` as StickerId, label: `${m.label} di Kertas`, color: INK, group: 'torn' as const, doodle: m.id })),
  ...PAPER.map(([id, label]) => ({ id, label, color: INK, shapes: '', group: 'paper' as const, art: PAPER_ART[id] })),
  ...RETRO.map(([kind, color, label]) => ({
    id: `retro-${kind}` as StickerId,
    label,
    color: INK,
    shapes: '',
    group: 'retro' as const,
    art: retroSvg(kind, color),
  })),
];

// The editor shows it as <img>, the canvas loads the same data URL.
export function stickerUrl(id: StickerId, color: StickerColor): string {
  const i = STICKERS.findIndex((m) => m.id === id);
  const m = STICKERS[i];
  const doodle = (k: number) => doodleSvg([{ shapes: STICKERS[k].shapes, color, width: 5 }], 3 + k * 7);
  const svg =
    i < 0 ? '' : (m.art ?? (m.doodle ? tornDoodle(doodle(STICKERS.findIndex((d) => d.id === m.doodle)), i) : doodle(i)));
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function stickerDefaultColor(id: StickerId): StickerColor {
  return STICKERS.find((m) => m.id === id)?.color ?? 'black';
}
