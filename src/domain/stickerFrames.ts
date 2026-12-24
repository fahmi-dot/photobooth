/**
 * Sticker-style illustrated frames: Pixabay art (public/frames/art, see SOURCES.json) with a white
 * die-cut edge, bold word art and outlined retro shapes, placed around the photos by code so every
 * layout (1-4 photos, 2x2, LDR) fits.
 */
import type { StyleDef } from './styles';
import { TAU, dot, fill, seeded, sideSpots, unit, type Paint } from './paint';

/** 'foot': centered in the style's title band below the caption (StyleDef.footer) */
export type Anchor = 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'l' | 'r' | 'side' | 'foot';
export type ShapeKind = 'burst' | 'spark' | 'heart' | 'smiley' | 'asterisk' | 'daisy' | 'star' | 'pin';

type Place = {
  at: Anchor;
  /** image width / word font size / shape diameter, as a fraction of the ornament unit (width capped at 720) */
  size: number;
  /** offsets as a fraction of the unit; negative bleeds off the edge */
  dx?: number;
  dy?: number;
  /** vertical center for 'l' / 'r', as a fraction of the height */
  y?: number;
  /** degrees; images get a small seeded tilt when left out */
  rot?: number;
  /** drawn before the photos, so it tucks behind their edges */
  under?: boolean;
};

export type ArtSpot =
  | (Place & {
      src: string;
      flip?: boolean;
      /** no die-cut edge and no shadow (watercolor, lace, grass) */
      plain?: boolean;
      /** a real object laid on the strip: no die-cut edge, soft shadow, may run off the edge */
      bare?: boolean;
    })
  | (Place & { word: string; font: WordFont; color: string; outline: string; look?: WordLook; /** label, tape and note fill */ bg?: string })
  | (Place & { shape: ShapeKind; color: string; outline?: string });

export type WordFont =
  | 'Bagel Fat One'
  | 'Titan One'
  | 'Shrikhand'
  | 'Chewy'
  | 'Rubik Bubbles'
  | 'Bungee Shade'
  | 'Monoton'
  | 'Special Elite'
  | 'Pacifico'
  | 'Lobster'
  | 'Rubik Wet Paint'
  | 'Press Start 2P'
  | 'Righteous'
  | 'Rampart One'
  | 'Abril Fatface'
  | 'Rye'
  | 'Permanent Marker'
  | 'Bungee'
  | 'Neonderthaw'
  | 'Rock Salt'
  | 'Pinyon Script'
  | 'Cinzel Decorative'
  | 'Gochi Hand'
  | 'Silkscreen'
  | 'Anton'
  | 'Sedgwick Ave Display'
  | 'Stardos Stencil'
  | 'Overpass'
  | 'Limelight'
  | 'Kaushan Script';

/**
 * sticker: white halo die-cut lettering. retro: stacked 3D extrude. flat: ink only (typewriter, print).
 * masthead: flat with a soft shadow, readable over a photo. label: on a paper plaque. tape: on a strip of washi tape. stamp: inked rubber stamp. note: sticky note.
 */
export type WordLook =
  | 'sticker'
  | 'retro'
  | 'flat'
  | 'masthead'
  | 'label'
  | 'tape'
  | 'stamp'
  | 'note'
  /** letters cut from magazines, each on its own scrap */
  | 'ransom'
  /** wooden letter tiles of a word game */
  | 'tiles'
  /** split-flap departure board */
  | 'flap'
  /** glowing neon tube */
  | 'neon'
  /** rough chalk on a board; bg is the board color */
  | 'chalk'
  /** embossed label-maker tape; bg is the tape color */
  | 'dymo'
  /** blind-pressed into the paper */
  | 'emboss'
  /** shiny foil balloon letters */
  | 'foil'
  /** marker scribble over a highlighter swipe; bg is the highlighter */
  | 'highlight'
  /** knitted into a sweater, stitch by stitch */
  | 'knit'
  /** arcade title: warm gradient over a hard drop shadow */
  | 'arcade'
  /** spray paint with an outline and drips */
  | 'spray'
  /** sprayed through a stencil: a little overspray around it */
  | 'stencil'
  /** green highway sign; bg is the sign color */
  | 'roadsign'
  /** chat bubble with a tail; bg is the bubble color */
  | 'bubble'
  /** candy-cane stripes inside a white and colored outline */
  | 'candy'
  /** gold glitter: sparkles over a base color */
  | 'glitter'
  /** gift tag on a string; bg is the tag color */
  | 'tag'
  /** written with a finger on a fogged window */
  | 'fog'
  /** telegram ticker tape, typed letter by letter */
  | 'ticker'
  /** art deco inline: gold letters with a hairline cut through them; bg is the cut color */
  | 'deco';

// ---------- loading ----------

const artCache = new Map<string, CanvasImageSource | null>();
const artUrl = (src: string) => `/frames/art/${src}.webp`;

/** A white die-cut edge around the art's alpha shape; null where there is no 2D canvas (tests). */
function dieCut(img: HTMLImageElement): HTMLCanvasElement | null {
  const pad = Math.round(Math.max(img.naturalWidth, img.naturalHeight) * 0.035) + 2;
  const c = document.createElement('canvas');
  c.width = img.naturalWidth + pad * 2;
  c.height = img.naturalHeight + pad * 2;
  const x = c.getContext('2d');
  if (!x) return null;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU;
    x.drawImage(img, pad + Math.cos(a) * pad, pad + Math.sin(a) * pad);
  }
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = '#FFFFFF';
  x.fillRect(0, 0, c.width, c.height);
  x.globalCompositeOperation = 'source-over';
  x.drawImage(img, pad, pad);
  return c;
}

const cacheKey = (src: string, plain?: boolean) => (plain ? `${src}#plain` : src);
const isBare = (spot: ArtSpot) => 'src' in spot && (spot.plain || spot.bare);

/** Load art and fonts before drawing; a missing file is skipped, never blocks (3 s cap). */
/** A photo or illustration loaded as is (see loadArt's images); undefined until it has loaded. */
export const artImage = (src: string): CanvasImageSource | undefined => artCache.get(cacheKey(src, true)) ?? undefined;

export function loadArt(spots: ArtSpot[], extraFonts: WordFont[] = [], images: string[] = []): Promise<void> {
  const jobs: Promise<unknown>[] = [];
  spots = [...spots, ...images.map((src): ArtSpot => ({ src, at: 'tl', size: 0, plain: true }))];
  const fonts = new Set<WordFont>(extraFonts);
  for (const spot of spots) {
    if ('word' in spot) {
      fonts.add(spot.font);
      if (spot.look === 'ransom') RANSOM_FONTS.forEach((f) => fonts.add(f));
    }
    if (!('src' in spot)) continue;
    const plain = isBare(spot);
    const key = cacheKey(spot.src, plain);
    if (artCache.has(key) || typeof Image === 'undefined') continue;
    artCache.set(key, null);
    jobs.push(
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          artCache.set(key, plain ? img : (dieCut(img) ?? img));
          resolve();
        };
        img.onerror = () => resolve();
        img.src = artUrl(spot.src);
      }),
    );
  }
  for (const f of fonts) jobs.push(Promise.resolve(document.fonts?.load?.(`80px "${f}"`)).catch(() => undefined));
  if (jobs.length === 0) return Promise.resolve();
  return Promise.race([Promise.all(jobs).then(() => {}), new Promise<void>((r) => setTimeout(r, 3000))]);
}

// ---------- shapes ----------

function starPath(c: CanvasRenderingContext2D, r: number, points: number, inner: number) {
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i * Math.PI) / points - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    if (i === 0) c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  c.closePath();
}

function sparkPath(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  c.moveTo(0, -r);
  c.quadraticCurveTo(r * 0.12, -r * 0.12, r, 0);
  c.quadraticCurveTo(r * 0.12, r * 0.12, 0, r);
  c.quadraticCurveTo(-r * 0.12, r * 0.12, -r, 0);
  c.quadraticCurveTo(-r * 0.12, -r * 0.12, 0, -r);
  c.closePath();
}

function heartPath(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  c.moveTo(0, r * 0.85);
  c.bezierCurveTo(-r * 1.25, -r * 0.05, -r * 0.6, -r * 1.05, 0, -r * 0.4);
  c.bezierCurveTo(r * 0.6, -r * 1.05, r * 1.25, -r * 0.05, 0, r * 0.85);
  c.closePath();
}

function circlePath(c: CanvasRenderingContext2D, r: number) {
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
}

/** Flat retro sticker: solid offset shadow, color fill, thick outline. Drawn around the origin. */
function drawShape(c: CanvasRenderingContext2D, kind: ShapeKind, r: number, color: string, outline: string) {
  const lw = Math.max(2, r * 0.1);
  const body = (path: () => void, fillColor: string) => {
    c.save();
    c.translate(r * 0.1, r * 0.12);
    path();
    c.fillStyle = outline;
    c.fill();
    c.restore();
    path();
    c.fillStyle = fillColor;
    c.fill();
    c.lineWidth = lw;
    c.strokeStyle = outline;
    c.stroke();
  };
  c.lineJoin = 'round';
  c.lineCap = 'round';
  if (kind === 'pin') {
    // push pin seen from above: soft drop shadow, glossy head
    c.fillStyle = 'rgba(0, 0, 0, 0.3)';
    dot(c, r * 0.25, r * 0.3, r * 0.62);
    const g = c.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r * 0.62);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.25, color);
    g.addColorStop(1, outline);
    c.fillStyle = g;
    dot(c, 0, 0, r * 0.62);
    return;
  }
  if (kind === 'burst') body(() => starPath(c, r, 12, 0.66), color);
  else if (kind === 'star') body(() => starPath(c, r, 5, 0.5), color);
  else if (kind === 'spark') body(() => sparkPath(c, r), color);
  else if (kind === 'heart') body(() => heartPath(c, r), color);
  else if (kind === 'smiley' || kind === 'daisy') {
    if (kind === 'daisy') {
      for (let i = 0; i < 9; i++) {
        c.save();
        c.rotate((i / 9) * TAU);
        body(() => {
          c.beginPath();
          c.ellipse(0, -r * 0.62, r * 0.26, r * 0.42, 0, 0, TAU);
        }, '#FFFFFF');
        c.restore();
      }
    }
    const face = kind === 'daisy' ? r * 0.42 : r;
    body(() => circlePath(c, face), color);
    c.fillStyle = outline;
    dot(c, -face * 0.33, -face * 0.18, face * 0.11);
    dot(c, face * 0.33, -face * 0.18, face * 0.11);
    c.beginPath();
    c.arc(0, face * 0.05, face * 0.48, Math.PI * 0.15, Math.PI * 0.85);
    c.lineWidth = lw * (kind === 'daisy' ? 0.7 : 1);
    c.stroke();
  } else if (kind === 'asterisk') {
    const arms = () => {
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI;
        c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        c.lineTo(-Math.cos(a) * r, -Math.sin(a) * r);
      }
    };
    c.save();
    c.translate(r * 0.1, r * 0.12);
    arms();
    c.lineWidth = r * 0.42;
    c.strokeStyle = outline;
    c.stroke();
    c.restore();
    arms();
    c.lineWidth = r * 0.42;
    c.strokeStyle = outline;
    c.stroke();
    c.lineWidth = r * 0.42 - lw * 2;
    c.strokeStyle = color;
    c.stroke();
  }
}

// ---------- word art ----------

function wordLines(word: string) {
  return word.split('\n');
}

type WordSpot = Extract<ArtSpot, { word: string }>;

const PADDED: WordLook[] = ['label', 'tape', 'stamp', 'note', 'dymo', 'highlight', 'roadsign', 'bubble', 'tag', 'ticker'];
/** looks drawn letter by letter, each in its own cell */
const CELLED: WordLook[] = ['ransom', 'tiles', 'flap'];
const RANSOM_FONTS: WordFont[] = ['Abril Fatface', 'Bungee', 'Special Elite', 'Rye', 'Anton', 'Permanent Marker', 'Lobster'];
const RANSOM_PAPER: Array<[string, string]> = [
  ['#FFFFFF', '#111111'],
  ['#111111', '#FFFFFF'],
  ['#FDE047', '#111111'],
  ['#EF4444', '#FFFFFF'],
  ['#E7E2D6', '#1F2937'],
  ['#93C5FD', '#0F172A'],
  ['#F9A8D4', '#4A0D2B'],
];

type Cell = { ch: string; w: number; font: WordFont; scale: number };

/** Per-letter cells for the celled looks; spaces are narrow gaps. */
function letterCells(c: CanvasRenderingContext2D, spot: WordSpot, px: number): { cells: Cell[]; width: number } {
  const rnd = seeded(spot.word.length * 31 + 7);
  const gap = px * (spot.look === 'ransom' ? 0.06 : 0.1);
  const cells = [...spot.word.replace(/\n/g, ' ')].map((ch): Cell => {
    if (ch === ' ') return { ch, w: px * 0.4, font: spot.font, scale: 1 };
    if (spot.look !== 'ransom') return { ch, w: px * 0.92, font: spot.font, scale: 1 };
    const font = RANSOM_FONTS[Math.floor(rnd() * RANSOM_FONTS.length)];
    const scale = 0.82 + rnd() * 0.3;
    const size = wordFont(c, px * scale, font);
    return { ch, w: (c.measureText(ch)?.width || size * 0.6) + px * 0.3, font, scale };
  });
  return { cells, width: cells.reduce((sum, cell) => sum + cell.w + gap, -gap) };
}

function wordFont(c: CanvasRenderingContext2D, px: number, font: WordFont) {
  // Press Start 2P and Monoton run wide; size them down so every font reads at the same visual size
  const scale = font === 'Press Start 2P' ? 0.62 : font === 'Monoton' || font === 'Bungee Shade' ? 0.82 : 1;
  c.font = `${Math.round(px * scale)}px "${font}", "Anton", sans-serif`;
  return px * scale;
}

function measureWord(c: CanvasRenderingContext2D, spot: WordSpot, px: number) {
  if (CELLED.includes(spot.look ?? 'sticker')) return { width: letterCells(c, spot, px).width, height: px * 1.3 };
  const size = wordFont(c, px, spot.font);
  const lines = wordLines(spot.word);
  const width = Math.max(...lines.map((l) => c.measureText(l)?.width || size * l.length * 0.6));
  const pad = PADDED.includes(spot.look ?? 'sticker') ? px * 0.9 : px * 0.3;
  return { width: width + pad, height: lines.length * px * 0.98 + pad * 0.7 };
}

function tapeStrip(c: CanvasRenderingContext2D, w: number, h: number) {
  const teeth = 5;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2);
  c.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= teeth; i++) c.lineTo(w / 2 - (i % 2 ? h * 0.06 : 0), -h / 2 + (h * i) / teeth);
  c.lineTo(-w / 2, h / 2);
  for (let i = 1; i <= teeth; i++) c.lineTo(-w / 2 + (i % 2 ? h * 0.06 : 0), h / 2 - (h * i) / teeth);
  c.closePath();
}

/** Lettering in one of the looks above, centered on the origin; bw/bh is the measured box. */
function drawWord(c: CanvasRenderingContext2D, spot: WordSpot, px: number, bw: number, bh: number) {
  const { color, outline } = spot;
  const look = spot.look ?? 'sticker';
  wordFont(c, px, spot.font);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  const lines = wordLines(spot.word);
  const top = -((lines.length - 1) * px * 0.98) / 2;
  const pass = (paint: (line: string, y: number) => void) => lines.forEach((line, i) => paint(line, top + i * px * 0.98));
  const stroke = (width: number, style: string | CanvasGradient) =>
    pass((line, y) => {
      c.lineWidth = width;
      c.strokeStyle = style;
      c.strokeText(line, 0, y);
    });
  const ink = (style: string | CanvasGradient | CanvasPattern) =>
    pass((line, y) => {
      c.fillStyle = style;
      c.fillText(line, 0, y);
    });

  if (CELLED.includes(look)) {
    drawCells(c, spot, px);
    return;
  }
  if (look === 'neon') {
    c.save();
    c.shadowColor = color;
    for (const blur of [px * 0.6, px * 0.3, px * 0.12]) {
      c.shadowBlur = blur;
      stroke(px * 0.05, color);
    }
    c.restore();
    stroke(px * 0.02, '#FFFFFF');
    c.globalAlpha = 0.9;
    ink('#FFF7FB');
    c.globalAlpha = 1;
    return;
  }
  if (look === 'chalk') {
    const rnd = seeded(spot.word.length * 13);
    c.save();
    c.globalAlpha = 0.32;
    for (let i = 0; i < 7; i++) {
      c.save();
      c.translate((rnd() - 0.5) * px * 0.05, (rnd() - 0.5) * px * 0.05);
      ink(color);
      c.restore();
    }
    // dust: specks of board color break the strokes up
    c.globalAlpha = 0.55;
    c.fillStyle = spot.bg ?? '#2F4A3A';
    for (let i = 0; i < (bw * bh) / (px * 0.9); i++) dot(c, (rnd() - 0.5) * bw, (rnd() - 0.5) * bh, rnd() * px * 0.03 + 0.4);
    c.restore();
    return;
  }
  if (look === 'dymo') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.35)';
    c.shadowBlur = px * 0.15;
    c.shadowOffsetY = px * 0.06;
    c.fillStyle = spot.bg ?? '#B91C1C';
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, px * 0.1);
    c.fill();
    c.restore();
    const sheen = c.createLinearGradient(0, -bh / 2, 0, bh / 2);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.25)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
    sheen.addColorStop(1, 'rgba(0, 0, 0, 0.18)');
    c.fillStyle = sheen;
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, px * 0.1);
    c.fill();
    c.save();
    c.translate(0, px * 0.04);
    ink('rgba(0, 0, 0, 0.35)');
    c.restore();
    ink(color);
    return;
  }
  if (look === 'emboss') {
    const d = Math.max(1, px * 0.03);
    c.save();
    c.translate(d, d);
    ink('rgba(255, 255, 255, 0.85)');
    c.restore();
    c.save();
    c.translate(-d, -d);
    ink('rgba(60, 40, 20, 0.35)');
    c.restore();
    ink(color);
    return;
  }
  if (look === 'foil') {
    const g = c.createLinearGradient(-bw / 2, -bh / 2, bw / 2, bh / 2);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.18, color);
    g.addColorStop(0.45, outline);
    g.addColorStop(0.62, color);
    g.addColorStop(0.8, '#FFFFFF');
    g.addColorStop(1, color);
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.3)';
    c.shadowBlur = px * 0.2;
    c.shadowOffsetY = px * 0.08;
    stroke(px * 0.1, outline);
    c.restore();
    ink(g);
    // a soft highlight near the top of each letter
    c.save();
    c.globalAlpha = 0.35;
    c.translate(-px * 0.02, -px * 0.05);
    ink('#FFFFFF');
    c.restore();
    c.globalAlpha = 0.55;
    ink(g);
    c.globalAlpha = 1;
    return;
  }
  if (look === 'highlight') {
    c.save();
    c.globalAlpha = 0.75;
    c.fillStyle = spot.bg ?? '#FDE047';
    c.beginPath();
    c.moveTo(-bw / 2, -bh * 0.05);
    c.lineTo(bw / 2, -bh * 0.18);
    c.lineTo(bw / 2 - px * 0.1, bh * 0.38);
    c.lineTo(-bw / 2 + px * 0.06, bh * 0.42);
    c.closePath();
    c.fill();
    c.restore();
    ink(color);
    return;
  }
  if (look === 'arcade') {
    c.save();
    c.translate(px * 0.09, px * 0.09);
    ink(outline);
    c.restore();
    const g = c.createLinearGradient(0, -bh / 2, 0, bh / 2);
    g.addColorStop(0.2, '#FEF08A');
    g.addColorStop(0.55, color);
    g.addColorStop(0.8, '#EF4444');
    ink(g);
    return;
  }
  if (look === 'spray') {
    const rnd = seeded(spot.word.length * 17 + 3);
    c.save();
    c.shadowColor = color;
    c.shadowBlur = px * 0.25;
    stroke(px * 0.16, outline);
    c.restore();
    ink(color);
    // drips run down from the bottom of the letters
    c.strokeStyle = color;
    c.lineCap = 'round';
    for (let i = 0; i < Math.max(3, spot.word.length / 3); i++) {
      const x = (rnd() - 0.5) * bw * 0.85;
      const len = px * (0.15 + rnd() * 0.4);
      c.lineWidth = px * (0.03 + rnd() * 0.03);
      c.beginPath();
      c.moveTo(x, px * 0.25);
      c.lineTo(x, px * 0.25 + len);
      c.stroke();
      c.fillStyle = color;
      dot(c, x, px * 0.25 + len, c.lineWidth * 0.9);
    }
    return;
  }
  if (look === 'stencil') {
    const rnd = seeded(spot.word.length * 29);
    c.save();
    c.globalAlpha = 0.18;
    c.fillStyle = color;
    for (let i = 0; i < 160; i++) dot(c, (rnd() - 0.5) * bw * 1.05, (rnd() - 0.5) * bh * 1.2, rnd() * px * 0.025 + 0.4);
    c.globalAlpha = 0.88;
    ink(color);
    c.restore();
    return;
  }
  if (look === 'roadsign') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.3)';
    c.shadowBlur = px * 0.2;
    c.shadowOffsetY = px * 0.08;
    c.fillStyle = spot.bg ?? '#0F6B3A';
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, px * 0.22);
    c.fill();
    c.restore();
    c.strokeStyle = color;
    c.lineWidth = Math.max(2, px * 0.06);
    c.beginPath();
    c.roundRect(-bw / 2 + px * 0.12, -bh / 2 + px * 0.12, bw - px * 0.24, bh - px * 0.24, px * 0.14);
    c.stroke();
    ink(color);
    return;
  }
  if (look === 'bubble') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.18)';
    c.shadowBlur = px * 0.2;
    c.shadowOffsetY = px * 0.06;
    c.fillStyle = spot.bg ?? '#FFFFFF';
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, bh * 0.45);
    c.moveTo(-bw / 2 + bh * 0.3, bh / 2 - 2);
    c.lineTo(-bw / 2 - px * 0.1, bh / 2 + px * 0.22);
    c.lineTo(-bw / 2 + bh * 0.75, bh / 2 - 2);
    c.fill();
    c.restore();
    ink(color);
    return;
  }
  if (look === 'candy') {
    stroke(px * 0.26, '#FFFFFF');
    stroke(px * 0.12, outline);
    ink(texture(c, px, (g, s) => {
      g.fillStyle = '#FFFFFF';
      g.fillRect(0, 0, s, s);
      g.fillStyle = color;
      for (let k = -1; k < 2; k++) {
        g.beginPath();
        g.moveTo(k * s, s);
        g.lineTo(k * s + s * 0.5, s);
        g.lineTo(k * s + s * 1.5, 0);
        g.lineTo(k * s + s, 0);
        g.fill();
      }
    }) ?? color);
    return;
  }
  if (look === 'glitter') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.35)';
    c.shadowBlur = px * 0.15;
    c.shadowOffsetY = px * 0.05;
    stroke(px * 0.06, outline);
    c.restore();
    ink(color);
    const sparkle = texture(c, px, (g, s) => {
      const rnd = seeded(7);
      for (let i = 0; i < 40; i++) {
        g.fillStyle = rnd() > 0.5 ? 'rgba(255, 255, 255, 0.9)' : 'rgba(120, 80, 0, 0.45)';
        g.fillRect(rnd() * s, rnd() * s, 1 + rnd() * 2, 1 + rnd() * 2);
      }
    });
    if (sparkle) ink(sparkle);
    return;
  }
  if (look === 'tag') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.25)';
    c.shadowBlur = px * 0.2;
    c.shadowOffsetY = px * 0.06;
    c.fillStyle = spot.bg ?? '#F5E6C8';
    const cut = bh * 0.32;
    c.beginPath();
    c.moveTo(-bw / 2 + cut, -bh / 2);
    c.lineTo(bw / 2, -bh / 2);
    c.lineTo(bw / 2, bh / 2);
    c.lineTo(-bw / 2 + cut, bh / 2);
    c.lineTo(-bw / 2 - px * 0.15, 0);
    c.closePath();
    c.fill();
    c.restore();
    c.fillStyle = 'rgba(0, 0, 0, 0.25)';
    dot(c, -bw / 2 + px * 0.12, 0, px * 0.08);
    c.strokeStyle = outline;
    c.lineWidth = Math.max(1.5, px * 0.03);
    c.beginPath();
    c.moveTo(-bw / 2 + px * 0.12, 0);
    c.bezierCurveTo(-bw / 2 - px * 0.4, -px * 0.3, -bw / 2 - px * 0.6, px * 0.2, -bw / 2 - px * 0.9, -px * 0.1);
    c.stroke();
    c.save();
    c.translate(px * 0.12, 0);
    ink(color);
    c.restore();
    return;
  }
  if (look === 'fog') {
    const rnd = seeded(spot.word.length * 11);
    c.save();
    c.globalAlpha = 0.3;
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate((rnd() - 0.5) * px * 0.04, (rnd() - 0.5) * px * 0.04);
      stroke(px * 0.06, color);
      ink(color);
      c.restore();
    }
    c.strokeStyle = color;
    c.lineCap = 'round';
    for (let i = 0; i < Math.max(3, spot.word.length / 3); i++) {
      const x = (rnd() - 0.5) * bw * 0.85;
      c.lineWidth = px * 0.035;
      c.beginPath();
      c.moveTo(x, px * 0.2);
      c.lineTo(x + (rnd() - 0.5) * px * 0.05, px * (0.4 + rnd() * 0.5));
      c.stroke();
    }
    c.restore();
    return;
  }
  if (look === 'ticker') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.25)';
    c.shadowBlur = px * 0.15;
    c.shadowOffsetY = px * 0.05;
    c.fillStyle = spot.bg ?? '#FBF7EC';
    c.fillRect(-bw / 2, -bh / 2, bw, bh);
    c.restore();
    // typed: each letter a little off its line and unevenly inked
    const rnd = seeded(spot.word.length * 5 + 1);
    const text = spot.word.replace(/\n/g, ' ');
    let x = -(c.measureText(text)?.width || px * text.length * 0.6) / 2;
    c.textAlign = 'left';
    for (const ch of text) {
      c.globalAlpha = 0.65 + rnd() * 0.35;
      c.fillStyle = color;
      c.fillText(ch, x, (rnd() - 0.5) * px * 0.08);
      x += c.measureText(ch)?.width || px * 0.6;
    }
    c.globalAlpha = 1;
    return;
  }
  if (look === 'deco') {
    const g = c.createLinearGradient(0, -bh / 2, 0, bh / 2);
    g.addColorStop(0, '#FDF0B5');
    g.addColorStop(0.5, color);
    g.addColorStop(1, outline);
    stroke(px * 0.1, g);
    ink(g);
    c.save();
    c.lineWidth = Math.max(1, px * 0.025);
    c.strokeStyle = spot.bg ?? '#0B0B0B';
    pass((line, y) => c.strokeText(line, 0, y));
    c.restore();
    return;
  }
  if (look === 'knit') {
    if (!knit(c, spot, px, bw, bh)) ink(color);
    return;
  }
  if (look === 'label' || look === 'note') {
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.22)';
    c.shadowBlur = px * 0.25;
    c.shadowOffsetY = px * 0.08;
    c.fillStyle = spot.bg ?? '#F3E9D6';
    c.beginPath();
    if (look === 'note') c.rect(-bw / 2, -bh / 2, bw, bh);
    else c.roundRect(-bw / 2, -bh / 2, bw, bh, px * 0.18);
    c.fill();
    c.restore();
    if (look === 'label') {
      c.strokeStyle = outline;
      c.lineWidth = Math.max(1.5, px * 0.035);
      c.beginPath();
      c.roundRect(-bw / 2 + px * 0.14, -bh / 2 + px * 0.14, bw - px * 0.28, bh - px * 0.28, px * 0.1);
      c.stroke();
    } else {
      c.fillStyle = 'rgba(0, 0, 0, 0.06)';
      c.fillRect(-bw / 2, -bh / 2, bw, px * 0.22);
    }
    ink(color);
    return;
  }
  if (look === 'tape') {
    c.save();
    c.globalAlpha = 0.88;
    c.fillStyle = spot.bg ?? '#FDE68A';
    tapeStrip(c, bw, bh);
    c.fill();
    c.restore();
    ink(color);
    return;
  }
  if (look === 'stamp') {
    c.save();
    c.globalAlpha = 0.82;
    c.strokeStyle = color;
    c.lineWidth = px * 0.07;
    c.beginPath();
    c.roundRect(-bw / 2, -bh / 2, bw, bh, px * 0.12);
    c.stroke();
    c.lineWidth = px * 0.03;
    c.beginPath();
    c.roundRect(-bw / 2 + px * 0.14, -bh / 2 + px * 0.14, bw - px * 0.28, bh - px * 0.28, px * 0.08);
    c.stroke();
    ink(color);
    c.restore();
    return;
  }
  if (look === 'flat' || look === 'masthead') {
    if (look === 'masthead') {
      c.shadowColor = 'rgba(0, 0, 0, 0.45)';
      c.shadowBlur = px * 0.18;
      c.shadowOffsetY = px * 0.04;
    }
    ink(color);
    return;
  }
  if (look === 'retro') {
    const depth = Math.max(3, Math.round(px * 0.1));
    for (let i = depth; i > 0; i--) {
      c.save();
      c.translate(i, i);
      stroke(px * 0.16, outline);
      ink(outline);
      c.restore();
    }
    stroke(px * 0.12, outline);
    ink(color);
    return;
  }
  const sh = px * 0.07;
  c.save();
  c.translate(sh, sh);
  stroke(px * 0.34, outline);
  c.restore();
  stroke(px * 0.34, '#FFFFFF');
  stroke(px * 0.15, outline);
  ink(color);
}

/** A small repeating fill (stripes, glitter) for lettering; null without a canvas (tests). */
function texture(c: CanvasRenderingContext2D, px: number, paint: (g: CanvasRenderingContext2D, size: number) => void) {
  if (typeof document === 'undefined' || typeof c.createPattern !== 'function') return null;
  const size = Math.max(8, Math.round(px * 0.35));
  const tile = document.createElement('canvas');
  tile.width = tile.height = size;
  const g = tile.getContext('2d');
  if (!g) return null;
  paint(g, size);
  return c.createPattern(tile, 'repeat');
}

/** The celled looks: ransom scraps, word-game tiles, split-flap cards. */
function drawCells(c: CanvasRenderingContext2D, spot: WordSpot, px: number) {
  const { cells, width } = letterCells(c, spot, px);
  const rnd = seeded(spot.word.length * 53 + 1);
  const gap = px * (spot.look === 'ransom' ? 0.06 : 0.1);
  const ch = px * 1.15;
  let x = -width / 2;
  cells.forEach((cell, i) => {
    const cx = x + cell.w / 2;
    x += cell.w + gap;
    if (cell.ch === ' ') return;
    c.save();
    if (spot.look === 'ransom') {
      const [paper, inkColor] = RANSOM_PAPER[Math.floor(rnd() * RANSOM_PAPER.length)];
      c.translate(cx, (rnd() - 0.5) * px * 0.16);
      c.rotate(((rnd() - 0.5) * 14 * Math.PI) / 180);
      const h = ch * (0.85 + rnd() * 0.2);
      c.shadowColor = 'rgba(0, 0, 0, 0.3)';
      c.shadowBlur = px * 0.08;
      c.shadowOffsetY = px * 0.03;
      c.fillStyle = paper;
      c.beginPath();
      // scissor-cut: a slightly skewed quad
      const j = () => (rnd() - 0.5) * px * 0.08;
      c.moveTo(-cell.w / 2 + j(), -h / 2 + j());
      c.lineTo(cell.w / 2 + j(), -h / 2 + j());
      c.lineTo(cell.w / 2 + j(), h / 2 + j());
      c.lineTo(-cell.w / 2 + j(), h / 2 + j());
      c.closePath();
      c.fill();
      c.shadowColor = 'transparent';
      wordFont(c, px * cell.scale, cell.font);
      c.fillStyle = inkColor;
      c.fillText(cell.ch, 0, px * 0.04);
    } else if (spot.look === 'tiles') {
      c.translate(cx, 0);
      c.rotate(((rnd() - 0.5) * 6 * Math.PI) / 180);
      const s = cell.w;
      c.shadowColor = 'rgba(0, 0, 0, 0.3)';
      c.shadowBlur = px * 0.1;
      c.shadowOffsetY = px * 0.06;
      c.fillStyle = '#C89B5E';
      c.beginPath();
      c.roundRect(-s / 2, -s / 2 + px * 0.05, s, s, px * 0.12);
      c.fill();
      c.shadowColor = 'transparent';
      const g = c.createLinearGradient(0, -s / 2, 0, s / 2);
      g.addColorStop(0, '#FBE7C2');
      g.addColorStop(1, '#EBC98F');
      c.fillStyle = g;
      c.beginPath();
      c.roundRect(-s / 2, -s / 2, s, s - px * 0.03, px * 0.12);
      c.fill();
      wordFont(c, px * 0.74, spot.font);
      c.fillStyle = spot.color;
      c.fillText(cell.ch.toUpperCase(), -px * 0.03, px * 0.01);
      wordFont(c, px * 0.2, spot.font);
      c.fillText(String(1 + ((cell.ch.charCodeAt(0) * 7) % 9)), s * 0.33, s * 0.3);
    } else {
      c.translate(cx, 0);
      const s = cell.w;
      c.fillStyle = spot.bg ?? '#1C1C1E';
      c.beginPath();
      c.roundRect(-s / 2, -ch / 2, s, ch, px * 0.08);
      c.fill();
      c.fillStyle = 'rgba(255, 255, 255, 0.07)';
      c.fillRect(-s / 2, -ch / 2, s, ch / 2);
      wordFont(c, px * 0.78, spot.font);
      c.fillStyle = spot.color;
      c.fillText(cell.ch.toUpperCase(), 0, px * 0.05);
      c.fillStyle = 'rgba(0, 0, 0, 0.75)';
      c.fillRect(-s / 2, -Math.max(1, px * 0.02), s, Math.max(2, px * 0.04));
    }
    c.restore();
  });
}

/** Knitted lettering: the word rasterised onto a stitch grid, each cell a V stitch. false without a canvas. */
function knit(c: CanvasRenderingContext2D, spot: WordSpot, px: number, bw: number, bh: number) {
  if (typeof document === 'undefined') return false;
  const cell = Math.max(2, px / 11);
  const cols = Math.ceil(bw / cell);
  const rows = Math.ceil(bh / cell);
  const grid = document.createElement('canvas');
  grid.width = cols;
  grid.height = rows;
  const g = grid.getContext('2d');
  if (!g) return false;
  wordFont(g, px / cell, spot.font);
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(spot.word.replace(/\n/g, ' '), cols / 2, rows / 2);
  const data = g.getImageData(0, 0, cols, rows).data;
  const stitch = (x: number, y: number, color: string) => {
    c.fillStyle = color;
    for (const side of [-1, 1]) {
      c.beginPath();
      c.ellipse(x + side * cell * 0.22, y, cell * 0.26, cell * 0.5, side * 0.5, 0, TAU);
      c.fill();
    }
  };
  for (let r = 0; r < rows; r++)
    for (let k = 0; k < cols; k++)
      if (data[(r * cols + k) * 4 + 3] > 110) stitch(-bw / 2 + (k + 0.5) * cell, -bh / 2 + (r + 0.5) * cell, spot.color);
  return true;
}

// ---------- placement ----------

/** Stickers read big and sit fully inside the frame, straddling photo edges, like a hand-made strip. */
const STICKER_GROW = 1.4;
const WORD_GROW = 1.3;
const MAX_BLEED = 0.015;
/** bottom word art clears the caption band (108 px at unit 720) */
const WORD_FOOTER_CLEAR = 0.16;

/** Draws the spots of one layer: under (before the photos) or over. footer is the style's title band. */
function drawSpots(ctx: CanvasRenderingContext2D, spots: ArtSpot[], w: number, h: number, footer = 0, under = false) {
  const u = unit(w);
  spots.forEach((spot, index) => {
    if (!!spot.under !== under) return;
    const loose = isBare(spot) || spot.under || spot.at === 'foot';
    let bw: number;
    let bh: number;
    let paint: (mirrored: boolean) => void;
    if ('src' in spot) {
      const img = artCache.get(cacheKey(spot.src, isBare(spot)));
      if (!img) return;
      const iw = (img as HTMLImageElement).naturalWidth || (img as HTMLCanvasElement).width;
      const ih = (img as HTMLImageElement).naturalHeight || (img as HTMLCanvasElement).height;
      bw = u * spot.size * (isBare(spot) ? 1 : STICKER_GROW);
      bh = (bw * ih) / Math.max(1, iw);
      paint = (mirrored) => {
        if (!spot.plain) {
          ctx.shadowColor = spot.bare ? 'rgba(40, 25, 10, 0.4)' : 'rgba(0, 0, 0, 0.22)';
          ctx.shadowBlur = u * (spot.bare ? 0.025 : 0.014);
          ctx.shadowOffsetY = u * (spot.bare ? 0.01 : 0.006);
        }
        const flip = !!spot.flip !== mirrored;
        ctx.drawImage(img, flip ? bw / 2 : -bw / 2, -bh / 2, flip ? -bw : bw, bh);
      };
    } else if ('word' in spot) {
      let px = u * spot.size * WORD_GROW;
      ({ width: bw, height: bh } = measureWord(ctx, spot, px));
      // a long title shrinks to fit the strip instead of running off it
      if (bw > w * 0.9) {
        px *= (w * 0.9) / bw;
        ({ width: bw, height: bh } = measureWord(ctx, spot, px));
      }
      const [ww, wh] = [bw, bh];
      const size = px;
      paint = () => drawWord(ctx, spot, size, ww, wh);
    } else {
      bw = bh = u * spot.size * STICKER_GROW;
      paint = () => drawShape(ctx, spot.shape, bw / 2.25, spot.color, spot.outline ?? '#1F1B16');
    }
    const bottom = spot.at === 'bl' || spot.at === 'br' || spot.at === 'b';
    const dx = (loose ? (spot.dx ?? 0) : Math.max(spot.dx ?? 0, -MAX_BLEED)) * u;
    const dy = ('word' in spot && bottom && !spot.under ? Math.max(spot.dy ?? 0, WORD_FOOTER_CLEAR) : loose ? (spot.dy ?? 0) : Math.max(spot.dy ?? 0, -MAX_BLEED)) * u;
    const left = spot.at === 'tl' || spot.at === 'bl' || spot.at === 'l';
    const centered = spot.at === 't' || spot.at === 'b' || spot.at === 'foot';
    const x = left ? dx : centered ? (w - bw) / 2 + dx : w - bw - dx;
    const y =
      spot.at === 'foot'
        ? h - (footer * u) / 2 - bh / 2 - u * 0.012 + dy
        : spot.at === 'l' || spot.at === 'r'
        ? (spot.y ?? 0.5) * h - bh / 2 + dy
        : spot.at === 'tl' || spot.at === 'tr' || spot.at === 't'
          ? dy
          : h - bh - dy;
    const places: Array<[number, number, boolean]> =
      spot.at === 'side' ? sideSpots(w, h, 0).map(([, sy, dir]) => [dir > 0 ? dx : w - bw - dx, sy - bh / 2 + dy, dir < 0]) : [[x, y, false]];
    const tilt = spot.rot ?? ('src' in spot && !isBare(spot) ? (seeded(index * 31 + spot.src.length)() - 0.5) * 16 : 0);
    for (const [px, py, mirrored] of places) {
      ctx.save();
      ctx.translate(px + bw / 2, py + bh / 2);
      ctx.rotate(((mirrored ? -tilt : tilt) * Math.PI) / 180);
      paint(mirrored);
      ctx.restore();
    }
  });
}

// ---------- backgrounds ----------

const plain = (color: string): Paint => (c, w, h) => fill(c, color, w, h);

const halftone =
  (base: string, ink: string): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    c.fillStyle = ink;
    const step = 16;
    const reach = Math.max(w, h) * 0.45;
    for (let y = 0; y < h + step; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x < w + step; x += step) {
        const d = Math.min(Math.hypot(x, y), Math.hypot(w - x, h - y), Math.hypot(w - x, y - h * 0.45));
        const r = 7.5 * Math.max(0, 1 - d / reach);
        if (r > 0.6) dot(c, x, y, r);
      }
    }
  };

/** Nested rounded bands from the edge in, like a retro poster border. */
const bands =
  (colors: string[], step = 16): Paint =>
  (c, w, h) => {
    colors.forEach((color, i) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(i * step, i * step, w - i * step * 2, h - i * step * 2, Math.max(0, 60 - i * 10));
      c.fill();
    });
  };

// ---------- styles ----------

export type ArtSpec = Omit<StyleDef, 'decorate' | 'photoRadius' | 'art'> & {
  photoRadius?: number;
  art: ArtSpot[];
  /** drawn after the spots, e.g. receipt lines or a barcode in the title band */
  overlay?: Paint;
  /** drawn over the photos but under the spots, e.g. torn paper laid over photo corners */
  cover?: Paint;
};

/** One word of art reads as the strip's title: it moves to a band below the caption. Several words stay put. */
function titleAtFoot(s: Omit<ArtSpec, 'overlay' | 'cover'>): Omit<ArtSpec, 'overlay' | 'cover'> {
  const words = s.art.filter((a): a is WordSpot => 'word' in a && a.word.trim() !== '');
  if (words.length !== 1) return s;
  const only = words[0];
  const footer = s.footer ?? Math.round((only.size * WORD_GROW + 0.08) * 100) / 100;
  if (only.at === 'foot') return { ...s, footer };
  const title: WordSpot = { ...only, at: 'foot', word: only.word.replace(/\n/g, ' '), dx: 0, dy: 0, y: undefined, rot: Math.max(-4, Math.min(4, only.rot ?? 0)), under: false };
  return { ...s, footer, art: s.art.map((a) => (a === only ? title : a)) };
}

export const artStyle = ({ overlay, cover, ...spec }: ArtSpec): StyleDef => {
  const s = titleAtFoot(spec);
  return {
  photoRadius: 10,
  ...s,
  background: (c, w, h) => {
    s.background(c, w, h);
    drawSpots(c, s.art, w, h, s.footer, true);
  },
  decorate: (c, w, h) => {
    cover?.(c, w, h);
    drawSpots(c, s.art, w, h, s.footer);
    overlay?.(c, w, h);
  },
  };
};

export const INK = '#1F1B16';

export const stickerStyles: StyleDef[] = [
  // ---------- Casual ----------
  // ---------- Manis ----------
  // ---------- Musiman ----------
  artStyle({ id: 'sunflower', label: 'Bunga Matahari', category: 'musiman', paper: '#FFF8DC', ink: '#3A2A05', muted: '#7A4F00', background: plain('#FFF8DC'),
    art: [{ src: 'sunflower-corner', at: 'tl', size: 0.75, dx: -0.06, dy: -0.06, plain: true }, { src: 'sunflower-spray', at: 'side', size: 0.24, dx: -0.04, plain: true }, { src: 'sunflower-corner', at: 'br', size: 0.75, dx: -0.06, dy: -0.06, rot: 180, plain: true }] }),
];
