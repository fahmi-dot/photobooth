/**
 * Sticker-style illustrated frames: Pixabay art (public/frames/art, see SOURCES.json) with a white
 * die-cut edge, bold word art and outlined retro shapes, placed around the photos by code so every
 * layout (1-4 photos, 2x2, LDR) fits.
 */
import type { StyleDef } from './styles';
import { TAU, checker, diagonalStripes, dot, fill, gingham, polka, seeded, sideSpots, unit, vGradient, type Paint } from './paint';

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
  | 'Bungee';

/**
 * sticker: white halo die-cut lettering. retro: stacked 3D extrude. flat: ink only (typewriter, print).
 * masthead: flat with a soft shadow, readable over a photo. label: on a paper plaque. tape: on a strip of washi tape. stamp: inked rubber stamp. note: sticky note.
 */
export type WordLook = 'sticker' | 'retro' | 'flat' | 'masthead' | 'label' | 'tape' | 'stamp' | 'note';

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
export function loadArt(spots: ArtSpot[]): Promise<void> {
  const jobs: Promise<unknown>[] = [];
  const fonts = new Set<WordFont>();
  for (const spot of spots) {
    if ('word' in spot) fonts.add(spot.font);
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

const PADDED: WordLook[] = ['label', 'tape', 'stamp', 'note'];

function wordFont(c: CanvasRenderingContext2D, px: number, font: WordFont) {
  // Press Start 2P and Monoton run wide; size them down so every font reads at the same visual size
  const scale = font === 'Press Start 2P' ? 0.62 : font === 'Monoton' || font === 'Bungee Shade' ? 0.82 : 1;
  c.font = `${Math.round(px * scale)}px "${font}", "Anton", sans-serif`;
  return px * scale;
}

function measureWord(c: CanvasRenderingContext2D, spot: WordSpot, px: number) {
  const size = wordFont(c, px, spot.font);
  const lines = wordLines(spot.word);
  const width = Math.max(...lines.map((l) => c.measureText(l).width || size * l.length * 0.6));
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
  const stroke = (width: number, style: string) =>
    pass((line, y) => {
      c.lineWidth = width;
      c.strokeStyle = style;
      c.strokeText(line, 0, y);
    });
  const ink = (style: string) =>
    pass((line, y) => {
      c.fillStyle = style;
      c.fillText(line, 0, y);
    });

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
      const px = u * spot.size * WORD_GROW;
      ({ width: bw, height: bh } = measureWord(ctx, spot, px));
      const [ww, wh] = [bw, bh];
      paint = () => drawWord(ctx, spot, px, ww, wh);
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

const gridPaper =
  (base: string, line: string, step = 34): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    c.strokeStyle = line;
    c.lineWidth = 2;
    c.beginPath();
    for (let x = step / 2; x < w; x += step) {
      c.moveTo(x, 0);
      c.lineTo(x, h);
    }
    for (let y = step / 2; y < h; y += step) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    c.stroke();
  };

export const notebook =
  (base: string, line: string, ring: string): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    c.strokeStyle = line;
    c.lineWidth = 2;
    c.beginPath();
    for (let y = 40; y < h; y += 30) {
      c.moveTo(0, y);
      c.lineTo(w, y);
    }
    c.stroke();
    for (let y = 22; y < h; y += 34) {
      c.fillStyle = 'rgba(0, 0, 0, 0.28)';
      dot(c, 14, y + 6, 6);
      c.strokeStyle = ring;
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(9, y, 9, 6, 0, Math.PI * 0.9, Math.PI * 2.1);
      c.stroke();
    }
  };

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

const rays =
  (base: string, ray: string, cy = 1.05): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    c.fillStyle = ray;
    const cx = w / 2;
    const y0 = h * cy;
    const R = Math.hypot(w, h) * 1.2;
    for (let i = 0; i < 36; i += 2) {
      const a0 = (i * TAU) / 36;
      const a1 = ((i + 1) * TAU) / 36;
      c.beginPath();
      c.moveTo(cx, y0);
      c.lineTo(cx + Math.cos(a0) * R, y0 + Math.sin(a0) * R);
      c.lineTo(cx + Math.cos(a1) * R, y0 + Math.sin(a1) * R);
      c.closePath();
      c.fill();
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

const skyGrass =
  (top: string, bottom: string, hill: string, hill2: string): Paint =>
  (c, w, h) => {
    vGradient(c, top, bottom, w, h);
    const rnd = seeded(5);
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let i = 0; i < Math.max(3, h / 320); i++) {
      const x = rnd() * w;
      const y = rnd() * h * 0.7;
      const s = 26 + rnd() * 22;
      c.beginPath();
      c.ellipse(x, y, s * 1.8, s * 0.8, 0, 0, TAU);
      c.ellipse(x - s, y + s * 0.15, s, s * 0.65, 0, 0, TAU);
      c.ellipse(x + s * 0.9, y - s * 0.25, s * 1.05, s * 0.85, 0, 0, TAU);
      c.fill();
    }
    c.fillStyle = hill2;
    c.beginPath();
    c.ellipse(w * 0.15, h, w * 0.75, h * 0.11, 0, 0, TAU);
    c.fill();
    c.fillStyle = hill;
    c.beginPath();
    c.ellipse(w * 0.9, h + h * 0.01, w * 0.8, h * 0.09, 0, 0, TAU);
    c.fill();
  };

/** Kraft base with overlapping paper scraps, scrapbook style. */
const scraps =
  (base: string, papers: string[]): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    const rnd = seeded(23);
    for (let i = 0; i < Math.max(10, (w * h) / 60000); i++) {
      c.save();
      c.translate(rnd() * w, rnd() * h);
      c.rotate((rnd() - 0.5) * 0.6);
      c.shadowColor = 'rgba(0, 0, 0, 0.18)';
      c.shadowBlur = 6;
      c.fillStyle = papers[i % papers.length];
      c.fillRect(-90, -60, 140 + rnd() * 120, 90 + rnd() * 90);
      c.restore();
    }
  };

const nightSky =
  (base: string, star: string): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    const rnd = seeded(77);
    c.fillStyle = star;
    for (let i = 0; i < (w * h) / 5000; i++) dot(c, rnd() * w, rnd() * h, 1 + rnd() * 2.4);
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

export const artStyle = ({ overlay, cover, ...s }: ArtSpec): StyleDef => ({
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
});

export const INK = '#1F1B16';

export const stickerStyles: StyleDef[] = [
  // ---------- Casual ----------
  artStyle({ id: 'good-vibes', label: 'Good Vibes', category: 'casual', paper: '#FEF3C7', ink: '#3A1E05', muted: '#9A3412', photoRadius: 12,
    background: bands(['#F59E0B', '#FB923C', '#F9A8D4', '#FEF3C7'], 14),
    art: [
      { shape: 'heart', color: '#F472B6', at: 'tl', size: 0.17, dx: 0.0, dy: 0.0, rot: -14 },
      { shape: 'spark', color: '#F97316', at: 'tr', size: 0.13, dx: 0.01, dy: 0.01 },
      { src: 'smiley-flower', at: 'l', y: 0.36, size: 0.17, dx: -0.04 },
      { word: 'GOOD\nVIBES', font: 'Bagel Fat One', look: 'retro', color: '#FB923C', outline: '#7C2D12', at: 'r', y: 0.62, size: 0.11, dx: -0.02, rot: -9 },
      { shape: 'daisy', color: '#FDE047', at: 'l', y: 0.8, size: 0.15, dx: -0.03 },
      { src: 'sun-cool', at: 'br', size: 0.2, dx: -0.03, dy: 0.06 },
    ] }),
  artStyle({ id: 'best-day', label: 'Best Day', category: 'casual', paper: '#7F1D1D', ink: '#FFFFFF', muted: '#FECACA', photoRadius: 6,
    background: rays('#7F1D1D', '#991B1B'),
    art: [
      { shape: 'burst', color: '#EF4444', outline: '#FFF7ED', at: 'tl', size: 0.17, dx: -0.02, dy: -0.02 },
      { src: 'lollipops', at: 'r', y: 0.28, size: 0.18, dx: -0.04, rot: 16 },
      { shape: 'heart', color: '#FB7185', outline: '#FFF7ED', at: 'l', y: 0.6, size: 0.15, dx: -0.03, rot: -18 },
      { word: 'Best\nDay!', font: 'Lobster', look: 'retro', color: '#FCA5A5', outline: '#450A0A', at: 'br', size: 0.1, dx: 0.02, dy: 0.1, rot: -8 },
      { shape: 'spark', color: '#FDE68A', outline: '#FFF7ED', at: 'r', y: 0.47, size: 0.1, dx: 0.0 },
    ] }),
  artStyle({ id: 'hello-purple', label: 'Hello!', category: 'casual', paper: '#1E1B4B', ink: '#FFFFFF', muted: '#C4B5FD', photoRadius: 8,
    background: plain('#1E1B4B'),
    art: [
      { shape: 'asterisk', color: '#A78BFA', outline: '#0F0B2E', at: 'tl', size: 0.2, dx: -0.04, dy: -0.04 },
      { shape: 'spark', color: '#C4B5FD', outline: '#0F0B2E', at: 'l', y: 0.48, size: 0.16, dx: -0.05 },
      { src: 'music-note', at: 'r', y: 0.3, size: 0.12, dx: -0.02, rot: 12 },
      { src: 'dino-music', at: 'r', y: 0.72, size: 0.24, dx: -0.06 },
      { word: 'hello!', font: 'Rubik Bubbles', color: '#F9A8D4', outline: '#0F0B2E', at: 'bl', size: 0.11, dx: 0.0, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'komik', label: 'Komik', category: 'casual', paper: '#FEF9C3', ink: '#1F1B16', muted: '#854D0E', photoRadius: 0,
    background: halftone('#FEF9C3', '#FACC15'),
    art: [
      { shape: 'burst', color: '#FDE047', at: 'tl', size: 0.2, dx: -0.03, dy: -0.03 },
      { word: 'HAHA', font: 'Bagel Fat One', color: '#FDE047', outline: INK, at: 'r', y: 0.24, size: 0.09, dx: -0.03, rot: 10 },
      { word: 'OMG!', font: 'Bungee', color: '#FDE047', outline: INK, at: 'l', y: 0.48, size: 0.1, dx: -0.03, rot: -12 },
      { word: 'BOOM!', font: 'Bagel Fat One', color: '#FACC15', outline: INK, at: 'br', size: 0.13, dx: -0.02, dy: 0.07, rot: -6 },
      { shape: 'burst', color: '#F97316', at: 'r', y: 0.7, size: 0.12, dx: -0.04 },
    ] }),
  artStyle({ id: 'bestie', label: 'Bestie', category: 'casual', paper: '#FEF3C7', ink: '#3A1E05', muted: '#B45309',
    background: gridPaper('#FEF3C7', '#FCD34D'),
    art: [
      { src: 'rainbow', at: 'tl', size: 0.24, dx: 0.02, dy: -0.01 },
      { src: 'cat-sleep', at: 'r', y: 0.28, size: 0.22, dx: -0.05 },
      { src: 'frog', at: 'l', y: 0.5, size: 0.17, dx: -0.05 },
      { src: 'snail', at: 'r', y: 0.7, size: 0.18, dx: -0.04 },
      { src: 'bunny-cool', at: 'bl', size: 0.2, dx: -0.03, dy: 0.02 },
      { word: 'BESTIE', font: 'Bungee', look: 'retro', color: '#F97316', outline: '#7C2D12', at: 'br', size: 0.09, dx: 0.03, dy: 0.09, rot: -4 },
    ] }),
  artStyle({ id: 'sunny-day', label: 'Hari Cerah', category: 'casual', paper: '#E0F2FE', ink: '#0C2A44', muted: '#1E4E8C',
    background: skyGrass('#BAE6FD', '#F0F9FF', '#4ADE80', '#86EFAC'),
    art: [
      { src: 'sun-cute', at: 'tr', size: 0.22, dx: -0.04, dy: -0.04 },
      { src: 'bird-robin', at: 'l', y: 0.3, size: 0.17, dx: -0.04 },
      { src: 'bee', at: 'r', y: 0.52, size: 0.15, dx: -0.03 },
      { src: 'grass', at: 'b', size: 1.02, dy: -0.02, plain: true, rot: 0 },
      { src: 'duck', at: 'br', size: 0.2, dx: 0.0, dy: 0.02 },
      { shape: 'daisy', color: '#FDE047', at: 'bl', size: 0.14, dx: 0.02, dy: 0.03 },
    ] }),
  artStyle({ id: 'catatan', label: 'Catatan', category: 'casual', paper: '#FFFFFF', ink: '#1F2937', muted: '#4338CA', photoRadius: 4,
    background: notebook('#FFFFFF', '#DBEAFE', '#9CA3AF'),
    art: [
      { src: 'paperclips', at: 'tr', size: 0.2, dx: 0.0, dy: -0.04, rot: 18 },
      { shape: 'star', color: '#FDE047', at: 'r', y: 0.4, size: 0.13, dx: -0.02 },
      { src: 'polaroid-cam', at: 'l', y: 0.62, size: 0.17, dx: -0.01 },
      { shape: 'heart', color: '#F87171', at: 'r', y: 0.78, size: 0.11, dx: -0.01, rot: 14 },
      { word: 'hype!', font: 'Permanent Marker', look: 'tape', bg: '#BFDBFE', color: '#1E3A8A', outline: '#1E3A8A', at: 'bl', size: 0.11, dx: 0.05, dy: 0.08, rot: -8 },
    ] }),
  artStyle({ id: 'jajan', label: 'Jajan', category: 'casual', paper: '#FFFBEB', ink: '#3A1E05', muted: '#B45309',
    background: (c, w, h) => gingham(c, w, h, '#FFFBEB', 'rgba(251, 191, 36, 0.35)'),
    art: [
      { src: 'donut', at: 'tl', size: 0.19, dx: -0.04, dy: -0.04 },
      { src: 'pizza', at: 'r', y: 0.34, size: 0.18, dx: -0.04 },
      { src: 'avocado', at: 'l', y: 0.56, size: 0.15, dx: -0.03 },
      { src: 'cherries', at: 'r', y: 0.74, size: 0.15, dx: -0.03 },
      { src: 'coffee-cup', at: 'bl', size: 0.19, dx: -0.02, dy: 0.02 },
      { word: 'yummy!', font: 'Pacifico', color: '#FB7185', outline: '#7F1D1D', at: 'br', size: 0.09, dx: 0.03, dy: 0.09, rot: -6 },
    ] }),
  artStyle({ id: 'dino-club', label: 'Dino Club', category: 'casual', paper: '#DCFCE7', ink: '#14301F', muted: '#166534',
    background: gridPaper('#DCFCE7', '#86EFAC', 40),
    art: [
      { shape: 'burst', color: '#A3E635', at: 'tr', size: 0.17, dx: -0.03, dy: -0.03 },
      { src: 'dino-yellow', at: 'l', y: 0.33, size: 0.2, dx: -0.05 },
      { src: 'dino-orange', at: 'r', y: 0.58, size: 0.2, dx: -0.05, flip: true },
      { word: 'RAWR!', font: 'Rubik Wet Paint', color: '#A3E635', outline: '#14532D', at: 'l', y: 0.8, size: 0.1, dx: -0.01, rot: -10 },
      { src: 'dino-skate', at: 'br', size: 0.22, dx: -0.02, dy: 0.02 },
    ] }),
  artStyle({ id: 'pug-life', label: 'Pug Life', category: 'casual', paper: '#CCFBF1', ink: '#12352A', muted: '#0F766E',
    background: (c, w, h) => polka(c, w, h, '#CCFBF1', '#99F6E4', 7, 36),
    art: [
      { src: 'pug', at: 't', size: 0.32, dy: -0.03, rot: 0 },
      { shape: 'heart', color: '#FB7185', at: 'l', y: 0.42, size: 0.13, dx: -0.02, rot: -16 },
      { shape: 'spark', color: '#FDE047', at: 'r', y: 0.6, size: 0.12, dx: -0.02 },
      { word: 'woof!', font: 'Rampart One', color: '#FDBA74', outline: '#7C2D12', at: 'br', size: 0.11, dx: 0.02, dy: 0.08, rot: -8 },
    ] }),
  artStyle({ id: 'kawaii-day', label: 'Kawaii Day', category: 'casual', paper: '#EEE8FF', ink: '#2E1A4F', muted: '#5B3FC4',
    background: (c, w, h) => checker(c, w, h, '#EEE8FF', '#E2D9FF', 36),
    art: [
      { src: 'rainbow', at: 't', size: 0.42, dy: -0.02, rot: 0 },
      { src: 'kitty-unicorn', at: 'r', y: 0.4, size: 0.2, dx: -0.05 },
      { shape: 'spark', color: '#F9A8D4', at: 'l', y: 0.55, size: 0.12, dx: -0.02 },
      { src: 'kitty', at: 'bl', size: 0.26, dx: -0.03, dy: 0.01 },
      { word: 'kawaii', font: 'Rubik Bubbles', color: '#F9A8D4', outline: '#6D28D9', at: 'br', size: 0.1, dx: 0.03, dy: 0.09, rot: -6 },
    ] }),
  artStyle({ id: 'strawberry-milk', label: 'Strawberry Milk', category: 'casual', paper: '#FFE4EC', ink: '#3A1F2B', muted: '#8A2D52',
    background: (c, w, h) => gingham(c, w, h, '#FFF1F5', 'rgba(244, 114, 182, 0.28)'),
    art: [
      { src: 'strawberry-2', at: 'tr', size: 0.22, dx: -0.04, dy: -0.04, rot: 14 },
      { src: 'strawberry-1', at: 'l', y: 0.4, size: 0.16, dx: -0.05 },
      { shape: 'heart', color: '#F472B6', at: 'r', y: 0.6, size: 0.12, dx: -0.02 },
      { src: 'bear-cake', at: 'bl', size: 0.27, dx: -0.03, dy: 0.0 },
      { word: 'sweet!', font: 'Pacifico', color: '#FB7185', outline: '#831843', at: 'br', size: 0.1, dx: 0.02, dy: 0.09, rot: -8 },
    ] }),
  artStyle({ id: 'starry-night', label: 'Malam Bintang', category: 'casual', paper: '#1B2545', ink: '#FFFFFF', muted: '#FDE68A',
    background: nightSky('#1B2545', 'rgba(253, 230, 138, 0.8)'),
    art: [
      { src: 'stars-moon', at: 'tr', size: 0.3, dx: -0.05, dy: -0.04 },
      { shape: 'star', color: '#FDE047', outline: '#0B1229', at: 'l', y: 0.45, size: 0.13, dx: -0.03 },
      { shape: 'spark', color: '#C4B5FD', outline: '#0B1229', at: 'r', y: 0.66, size: 0.11, dx: -0.02 },
      { word: 'good\nnight', font: 'Pacifico', color: '#FDE68A', outline: '#0B1229', at: 'bl', size: 0.1, dx: 0.02, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'jalan-jalan', label: 'Jalan-jalan', category: 'casual', paper: '#E0F2FE', ink: '#0C2A44', muted: '#1E4E8C',
    background: (c, w, h) => diagonalStripes(c, w, h, '#E0F2FE', 'rgba(56, 189, 248, 0.18)'),
    art: [
      { src: 'earth-smile', at: 'tl', size: 0.2, dx: -0.03, dy: -0.03 },
      { src: 'retro-cam', at: 'r', y: 0.36, size: 0.2, dx: -0.05 },
      { src: 'pineapple', at: 'l', y: 0.62, size: 0.15, dx: -0.03 },
      { word: 'trip!', font: 'Lobster', look: 'retro', color: '#38BDF8', outline: '#0C4A6E', at: 'br', size: 0.11, dx: 0.02, dy: 0.08, rot: -7 },
    ] }),

  // ---------- Manis ----------
  artStyle({ id: 'love-bear', label: 'Love Bear', category: 'manis', paper: '#FFE9EE', ink: '#4A1020', muted: '#9F1239',
    background: bands(['#FDA4AF', '#FECDD3', '#FFE9EE'], 16),
    art: [
      { src: 'heart-cute', at: 'tr', size: 0.2, dx: -0.02, dy: -0.03, rot: 10 },
      { shape: 'heart', color: '#FB7185', at: 'l', y: 0.38, size: 0.14, dx: -0.03, rot: -14 },
      { shape: 'heart', color: '#F9A8D4', at: 'r', y: 0.6, size: 0.11, dx: -0.02, rot: 12 },
      { src: 'bear-heart', at: 'bl', size: 0.27, dx: -0.03, dy: 0.0 },
      { word: 'Love\nYou', font: 'Lobster', color: '#FB7185', outline: '#881337', at: 'br', size: 0.1, dx: 0.02, dy: 0.08, rot: -8 },
    ] }),
  artStyle({ id: 'sayang', label: 'Sayang', category: 'manis', paper: '#FFF1F5', ink: '#4A1020', muted: '#9F1239',
    background: rays('#FFE4EC', '#FFD1DF', 0.5),
    art: [
      { shape: 'heart', color: '#F43F5E', at: 'tl', size: 0.18, dx: -0.02, dy: -0.02, rot: -12 },
      { src: 'hearts-watercolor', at: 'r', y: 0.3, size: 0.18, dx: -0.04 },
      { shape: 'spark', color: '#FDA4AF', at: 'l', y: 0.55, size: 0.12, dx: -0.02 },
      { src: 'heart-love-pot', at: 'r', y: 0.74, size: 0.16, dx: -0.03 },
      { word: 'Sayang!', font: 'Pacifico', color: '#F43F5E', outline: '#4C0519', at: 'bl', size: 0.1, dx: 0.03, dy: 0.09, rot: -6 },
    ] }),
  artStyle({ id: 'pretty-bow', label: 'Pita Cantik', category: 'manis', paper: '#FFF5F8', ink: '#3A1F2B', muted: '#9D174D',
    background: (c, w, h) => diagonalStripes(c, w, h, '#FFF5F8', 'rgba(249, 168, 212, 0.35)'),
    art: [
      { src: 'bow-polka', at: 't', size: 0.32, dy: -0.04, rot: 0 },
      { src: 'bow-red', at: 'l', y: 0.42, size: 0.15, dx: -0.04 },
      { src: 'bow-pastel', at: 'r', y: 0.66, size: 0.2, dx: -0.05 },
      { word: 'cutie', font: 'Rubik Bubbles', color: '#F9A8D4', outline: '#9D174D', at: 'br', size: 0.11, dx: 0.03, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'sakura', label: 'Sakura', category: 'manis', paper: '#FFF1F5', ink: '#4A1020', muted: '#9F1239',
    background: plain('#FFF1F5'),
    art: [
      { src: 'sakura-branch', at: 'tl', size: 0.58, dx: -0.08, dy: -0.04, plain: true },
      { src: 'butterfly-monarch', at: 'r', y: 0.42, size: 0.14, dx: -0.02, rot: 15 },
      { src: 'sakura-branch-bird', at: 'br', size: 0.55, dx: -0.06, dy: 0.04, flip: true, plain: true },
      { word: 'spring', font: 'Pacifico', color: '#F9A8D4', outline: '#831843', at: 'l', y: 0.66, size: 0.09, dx: 0.0, rot: -10 },
    ] }),
  artStyle({ id: 'butterfly-garden', label: 'Kupu-kupu', category: 'manis', paper: '#F3EEFF', ink: '#2E1A4F', muted: '#6D28D9',
    background: gridPaper('#F3EEFF', '#E4D9FF'),
    art: [
      { src: 'butterfly-blue', at: 'tr', size: 0.22, dx: -0.02, dy: -0.03, rot: 18 },
      { src: 'floral-violet', at: 'l', y: 0.36, size: 0.2, dx: -0.05 },
      { src: 'butterfly-monarch', at: 'r', y: 0.62, size: 0.18, dx: -0.03, rot: -12 },
      { shape: 'spark', color: '#C4B5FD', at: 'l', y: 0.78, size: 0.11, dx: -0.01 },
      { word: 'flutter', font: 'Lobster', color: '#A78BFA', outline: '#4C1D95', at: 'br', size: 0.1, dx: 0.02, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'teddy', label: 'Teddy', category: 'manis', paper: '#FFF6EC', ink: '#3A2412', muted: '#8A4B12',
    background: (c, w, h) => polka(c, w, h, '#FFF6EC', '#FDE3C8', 8, 40),
    art: [
      { src: 'hearts-watercolor', at: 't', size: 0.28, dy: -0.02, rot: 0 },
      { src: 'bear-cute', at: 'l', y: 0.45, size: 0.18, dx: -0.04 },
      { shape: 'heart', color: '#F87171', at: 'r', y: 0.62, size: 0.12, dx: -0.02 },
      { src: 'bear-heart', at: 'br', size: 0.26, dx: -0.03, dy: 0.0 },
      { word: 'hug me', font: 'Rampart One', color: '#FDBA74', outline: '#7C2D12', at: 'bl', size: 0.1, dx: 0.03, dy: 0.08, rot: -6 },
    ] }),

  // ---------- Elegan (watercolor art, no die-cut edges, no word art) ----------
  artStyle({ id: 'gold-floral', label: 'Gold Floral', category: 'elegan', paper: '#FBF8F2', ink: '#2A2416', muted: '#7A5A14', photoRadius: 0, background: plain('#FBF8F2'),
    art: [{ src: 'gold-floral', at: 'tl', size: 0.62, dx: -0.1, dy: -0.1, plain: true }, { src: 'gold-floral', at: 'br', size: 0.62, dx: -0.1, dy: -0.1, rot: 180, plain: true }] }),
  artStyle({ id: 'rose-garden', label: 'Mawar', category: 'elegan', paper: '#FDF3EF', ink: '#3A1515', muted: '#9F1239', photoRadius: 0, background: plain('#FDF3EF'),
    art: [{ src: 'rose-watercolor', at: 'tl', size: 0.34, dx: -0.05, dy: -0.05, rot: -20, plain: true }, { src: 'leaf-sprig', at: 'side', size: 0.18, dx: -0.04, plain: true }, { src: 'rose-watercolor', at: 'br', size: 0.36, dx: -0.05, dy: -0.04, flip: true, rot: 15, plain: true }] }),
  artStyle({ id: 'floral-wreath', label: 'Karangan Bunga', category: 'elegan', paper: '#FFFFFF', ink: '#2A2416', muted: '#7A4E1D', photoRadius: 0, background: plain('#FFFFFF'),
    art: [{ src: 'wreath-rose', at: 'tl', size: 0.34, dx: -0.06, dy: -0.06, plain: true }, { src: 'floral-pastel', at: 'side', size: 0.2, dx: -0.04, plain: true }, { src: 'floral-pastel', at: 'br', size: 0.26, dx: -0.02, plain: true }] }),
  artStyle({ id: 'botanical', label: 'Botanical', category: 'elegan', paper: '#F5F0E6', ink: '#1E3320', muted: '#3D6B37', photoRadius: 0, background: plain('#F5F0E6'),
    art: [{ src: 'leaf-green', at: 'tr', size: 0.4, dx: -0.04, dy: -0.03, rot: -20, plain: true }, { src: 'leaf-sprig', at: 'side', size: 0.22, dx: -0.05, plain: true }, { src: 'leaves-pastel', at: 'bl', size: 0.4, dx: -0.03, dy: -0.02, plain: true }] }),
  artStyle({ id: 'blush-floral', label: 'Blush Floral', category: 'elegan', paper: '#FDECEF', ink: '#4A1020', muted: '#9F1239', photoRadius: 0, background: plain('#FDECEF'),
    art: [{ src: 'floral-corner-pink', at: 'tr', size: 0.6, dx: -0.04, dy: -0.04, plain: true }, { src: 'floral-red', at: 'side', size: 0.18, dx: -0.04, plain: true }, { src: 'floral-corner-pink', at: 'bl', size: 0.6, dx: -0.04, dy: -0.04, rot: 180, plain: true }] }),

  // ---------- Musiman ----------
  artStyle({ id: 'summer', label: 'Summer', category: 'musiman', paper: '#FFF7D6', ink: '#3A2A05', muted: '#B45309',
    background: rays('#FFE8A3', '#FFF2C2', 0.0),
    art: [
      { src: 'sun-cool', at: 'tr', size: 0.24, dx: -0.04, dy: -0.04 },
      { src: 'pineapple', at: 'l', y: 0.42, size: 0.16, dx: -0.04 },
      { shape: 'daisy', color: '#FB923C', at: 'r', y: 0.62, size: 0.14, dx: -0.03 },
      { word: 'Summer!', font: 'Lobster', look: 'retro', color: '#FB923C', outline: '#7C2D12', at: 'bl', size: 0.1, dx: 0.02, dy: 0.08, rot: -7 },
    ] }),
  artStyle({ id: 'spring-tulip', label: 'Musim Semi', category: 'musiman', paper: '#F2FBEF', ink: '#1E3320', muted: '#3D6B37',
    background: gridPaper('#F2FBEF', '#D9F2D0'),
    art: [
      { src: 'butterfly-blue', at: 'tr', size: 0.2, dx: -0.01, dy: -0.02, rot: 15 },
      { shape: 'daisy', color: '#FDE047', at: 'l', y: 0.45, size: 0.14, dx: -0.03 },
      { src: 'tulip-pink', at: 'bl', size: 0.24, dx: -0.01, dy: 0.0 },
      { src: 'tulip-pink', at: 'br', size: 0.24, dx: -0.01, dy: 0.0, flip: true },
    ] }),
  artStyle({ id: 'sunflower', label: 'Bunga Matahari', category: 'musiman', paper: '#FFF8DC', ink: '#3A2A05', muted: '#7A4F00', background: plain('#FFF8DC'),
    art: [{ src: 'sunflower-corner', at: 'tl', size: 0.75, dx: -0.06, dy: -0.06, plain: true }, { src: 'sunflower-spray', at: 'side', size: 0.24, dx: -0.04, plain: true }, { src: 'sunflower-corner', at: 'br', size: 0.75, dx: -0.06, dy: -0.06, rot: 180, plain: true }] }),
  artStyle({ id: 'christmas-joy', label: 'Natal Ceria', category: 'musiman', paper: '#7F1D1D', ink: '#FFFFFF', muted: '#FDE68A',
    background: (c, w, h) => checker(c, w, h, '#7F1D1D', '#8F2222', 40),
    art: [
      { src: 'holly', at: 'tl', size: 0.24, dx: -0.03, dy: -0.03 },
      { src: 'christmas-bells', at: 'tr', size: 0.22, dx: -0.02, dy: -0.02 },
      { src: 'snowflake-ice', at: 'side', size: 0.13, dx: -0.02 },
      { src: 'ornament-bow', at: 'br', size: 0.2, dx: -0.01, dy: 0.0 },
      { word: 'Merry\nXmas!', font: 'Shrikhand', look: 'retro', color: '#FDE68A', outline: '#450A0A', at: 'bl', size: 0.09, dx: 0.03, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'winter', label: 'Musim Dingin', category: 'musiman', paper: '#E8F4FB', ink: '#10243F', muted: '#1E4E8C',
    background: (c, w, h) => polka(c, w, h, '#E8F4FB', '#FFFFFF', 5, 30),
    art: [
      { src: 'snowflake-ice', at: 'tr', size: 0.22, dx: -0.03, dy: -0.03 },
      { src: 'snowflake-ice', at: 'l', y: 0.5, size: 0.14, dx: -0.03 },
      { src: 'holly', at: 'br', size: 0.2, dx: -0.01, dy: 0.0 },
      { word: 'brrr!', font: 'Rampart One', color: '#7DD3FC', outline: '#0C4A6E', at: 'bl', size: 0.11, dx: 0.03, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'lebaran-lantern', label: 'Lentera Lebaran', category: 'musiman', paper: '#064E3B', ink: '#FFFFFF', muted: '#FCD34D',
    background: nightSky('#064E3B', 'rgba(252, 211, 77, 0.7)'),
    art: [
      { src: 'lanterns', at: 'tr', size: 0.44, dx: -0.06, dy: -0.08 },
      { shape: 'star', color: '#FCD34D', outline: '#022C22', at: 'l', y: 0.45, size: 0.12, dx: -0.02 },
      { src: 'lanterns', at: 'bl', size: 0.4, dx: -0.06, dy: -0.02 },
    ] }),
  artStyle({ id: 'birthday-party', label: 'Pesta Ulang Tahun', category: 'musiman', paper: '#FFF7ED', ink: '#3A1E05', muted: '#C2410C',
    background: bands(['#F472B6', '#60A5FA', '#FBBF24', '#FFF7ED'], 12),
    art: [
      { src: 'balloons', at: 'tl', size: 0.26, dx: -0.04, dy: -0.02 },
      { src: 'balloons-confetti', at: 'r', y: 0.4, size: 0.18, dx: -0.04 },
      { shape: 'burst', color: '#FBBF24', at: 'l', y: 0.6, size: 0.13, dx: -0.02 },
      { src: 'cake-tier', at: 'br', size: 0.22, dx: -0.01, dy: 0.0 },
      { word: 'HBD!', font: 'Bagel Fat One', color: '#F472B6', outline: '#831843', at: 'bl', size: 0.11, dx: 0.03, dy: 0.08, rot: -7 },
    ] }),

  // ---------- Vintage ----------
  artStyle({ id: 'memories', label: 'Kenangan', category: 'vintage', paper: '#EADBC2', ink: '#2E1F0E', muted: '#6B4A1F', photoRadius: 0,
    background: scraps('#C9AE85', ['#EADBC2', '#F3E9D6', '#D9C29C', '#E8D5B5']),
    art: [
      { src: 'film', at: 'tl', size: 0.34, dx: -0.06, dy: -0.02, rot: -14 },
      { src: 'clapper', at: 'r', y: 0.32, size: 0.17, dx: -0.04 },
      { src: 'compass', at: 'l', y: 0.6, size: 0.16, dx: -0.04 },
      { src: 'retro-cam', at: 'br', size: 0.2, dx: -0.02, dy: 0.0 },
      { word: 'memories', font: 'Special Elite', look: 'label', bg: '#F3E9D6', color: '#3B2A14', outline: '#3B2A14', at: 'bl', size: 0.08, dx: 0.03, dy: 0.08, rot: -5 },
    ] }),
  artStyle({ id: 'postcard', label: 'Kartu Pos', category: 'vintage', paper: '#F3E9D2', ink: '#3B2A14', muted: '#7A4E1D', photoRadius: 0,
    background: (c, w, h) => {
      fill(c, '#B9A27E', w, h);
      c.fillStyle = '#F3E9D2';
      c.fillRect(10, 10, w - 20, h - 20);
    },
    art: [
      { src: 'stamp-sail', at: 'tr', size: 0.22, dx: 0.02, dy: 0.01, rot: 6 },
      { src: 'earth-smile', at: 'l', y: 0.5, size: 0.14, dx: -0.03 },
      { src: 'stamp-postmark', at: 'bl', size: 0.32, dx: 0.02, dy: 0.02, plain: true },
    ] }),
  artStyle({ id: 'retro-cassette', label: 'Kaset Retro', category: 'vintage', paper: '#FFE8C7', ink: '#3A1E05', muted: '#9A3412', photoRadius: 0,
    background: rays('#FFE8C7', 'rgba(251, 146, 60, 0.25)'),
    art: [
      { src: 'cassette', at: 'tl', size: 0.24, dx: -0.04, dy: -0.03, rot: 14 },
      { src: 'music-note', at: 'r', y: 0.45, size: 0.12, dx: -0.02 },
      { src: 'cassette', at: 'br', size: 0.3, dx: -0.03, dy: 0.0, rot: -10 },
      { word: 'retro', font: 'Righteous', look: 'retro', color: '#FB923C', outline: '#431407', at: 'bl', size: 0.1, dx: 0.03, dy: 0.08, rot: -6 },
    ] }),
  artStyle({ id: 'lace', label: 'Renda', category: 'vintage', paper: '#F7F1E6', ink: '#2E1F0E', muted: '#6B4A1F', photoRadius: 0, background: plain('#F7F1E6'),
    art: [{ src: 'lace-floral', at: 't', size: 1, dy: -0.24, plain: true }, { src: 'lace-floral', at: 'b', size: 1, dy: -0.24, rot: 180, plain: true }] }),
];
