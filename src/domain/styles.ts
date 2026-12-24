import { seeded, fill, unit, type Paint } from './paint';

export { seeded };
import { loadArt, stickerStyles, type ArtSpot, type WordFont } from './stickerFrames';
import type { PhotoLook } from './photoShapes';
import { patternStyles } from './patterns';
import { conceptStyles } from './conceptFrames';
import { shapeStyles } from './shapeFrames';
export type StyleCategory = 'klasik' | 'polos' | 'pola' | 'casual' | 'manis' | 'elegan' | 'vintage' | 'musiman';

export const CATEGORIES: { id: StyleCategory; label: string }[] = [
  { id: 'klasik', label: 'Klasik' },
  { id: 'polos', label: 'Polos' },
  { id: 'pola', label: 'Pola' },
  { id: 'casual', label: 'Casual' },
  { id: 'manis', label: 'Manis' },
  { id: 'elegan', label: 'Elegan' },
  { id: 'vintage', label: 'Vintage' },
  { id: 'musiman', label: 'Musiman' },
];


export type StyleDef = {
  id: string;
  label: string;
  category: StyleCategory;
  /** dominant background color; caption ink and muted must meet AA on it */
  paper: string;
  ink: string;
  muted: string;
  photoRadius: number;
  /** drawn before the photos */
  background: Paint;
  /** drawn after the photos */
  decorate: Paint;
  /** illustrations the decorate step draws; load them first with loadStyleArt */
  art?: ArtSpot[];
  /** extra title band below the caption, as a fraction of the ornament unit (see footerExtra) */
  footer?: number;
  /** caption gets a halo in this color so it reads on a busy background */
  captionHalo?: string;
  /** solid outline around every photo, as [color, width as a fraction of the ornament unit] */
  photoBorder?: [string, number];
  /** margin around the photos in px at export size (default 40): wider shows more of the scene */
  pad?: number;
  /** margin above the photos in px (default: pad), room for a sky or a title on top */
  top?: number;
  /** space between photos in px (default 24 in strips, 22 in LDR rows) */
  gap?: number;
  /** photo shape (torn paper, stamp, polaroid, arch...), tilt and tape; plain rectangle when left out */
  photo?: PhotoLook;
  /** fonts a background or overlay paints with, loaded with the art */
  fonts?: WordFont[];
  /** photos the style's own painters draw (artImage), loaded with its art */
  images?: string[];
};

/** Height in px of a style's title band for a canvas of width w. */
export const footerExtra = (id: string, w: number) => Math.round(unit(w) * (getStyle(id).footer ?? 0));

type LegacyId = 'seoul' | 'film' | 'scrapbook' | 'editorial' | 'noir' | 'contact';


function legacyBackground(ctx: CanvasRenderingContext2D, t: LegacyId, w: number, h: number): void {
  ctx.save();
  ctx.fillStyle = { seoul: '#FFFFFF', film: '#121212', scrapbook: '#E7D3B8', editorial: '#ECE7DC', noir: '#141412', contact: '#111111' }[t];
  ctx.fillRect(0, 0, w, h);

  if (t === 'scrapbook' || t === 'editorial') {
    const rnd = seeded(7);
    ctx.fillStyle = t === 'scrapbook' ? 'rgba(90, 60, 30, 0.12)' : 'rgba(22, 22, 20, 0.07)';
    for (let i = 0; i < (w * h) / 3000; i++) {
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === 'noir') {
    // Lime light spill from the bottom-right, like the reference's green window light.
    const g = ctx.createRadialGradient(w, h, 10, w, h, Math.max(w, h) * 0.7);
    g.addColorStop(0, 'rgba(163, 230, 53, 0.22)');
    g.addColorStop(1, 'rgba(163, 230, 53, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();
}

function legacyDecorate(ctx: CanvasRenderingContext2D, t: LegacyId, w: number, h: number): void {
  ctx.save();
  if (t === 'seoul') {
    ctx.strokeStyle = '#1F2335';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = 'rgba(31, 35, 53, 0.55)';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OUR.SHOOTS', w - 26, h - 24);
  } else if (t === 'film') {
    ctx.fillStyle = '#F2F2F2';
    for (let y = 14; y < h - 20; y += 34) {
      ctx.beginPath();
      ctx.roundRect(9, y, 14, 20, 3);
      ctx.roundRect(w - 23, y, 14, 20, 3);
      ctx.fill();
    }
    ctx.fillStyle = '#FF8A1F';
    ctx.font = '700 13px "Courier New", monospace';
    ctx.fillText('OUR.SHOOTS 400', 34, h - 14);
  } else if (t === 'scrapbook') {
    // Torn edge: darker kraft band between the canvas edge and a jagged inner line.
    const rnd = seeded(11);
    const inset = () => 10 + rnd() * 10;
    ctx.beginPath();
    ctx.rect(0, 0, w, h);
    ctx.moveTo(inset(), inset());
    for (let x = 20; x < w; x += 18) ctx.lineTo(x, inset());
    for (let y = 20; y < h; y += 18) ctx.lineTo(w - inset(), y);
    for (let x = w - 20; x > 0; x -= 18) ctx.lineTo(x, h - inset());
    for (let y = h - 20; y > 0; y -= 18) ctx.lineTo(inset(), y);
    ctx.closePath();
    ctx.fillStyle = '#C9AC85';
    ctx.fill('evenodd');
    ctx.fillStyle = 'rgba(255, 236, 170, 0.8)';
    for (const [x, rot] of [
      [70, -0.5],
      [w - 70, 0.5],
    ]) {
      ctx.save();
      ctx.translate(x, 30);
      ctx.rotate(rot);
      ctx.fillRect(-55, -14, 110, 28);
      ctx.restore();
    }
  } else if (t === 'editorial') {
    ctx.fillStyle = '#161614';
    ctx.font = '400 22px Anton, "Arial Narrow", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('OUR.SHOOTS', 40, 31);
    ctx.fillRect(170, 22, w - 210, 1.5);
    ctx.fillRect(40, h - 16, w - 80, 1.5);
    ctx.fillStyle = 'rgba(236, 231, 220, 0.85)';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.18)';
    ctx.shadowBlur = 6;
    ctx.translate(w - 56, 46);
    ctx.rotate(0.6);
    ctx.fillRect(-48, -13, 96, 26);
  } else if (t === 'noir') {
    ctx.fillStyle = '#F2EFE6';
    ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText('OUR.SHOOTS', 40, 22);
    ctx.fillStyle = '#A3E635';
    ctx.fillRect(40, 28, 36, 3);
    ctx.strokeStyle = '#A3E635';
    ctx.lineWidth = 3;
    const L = 28;
    const i = 14;
    ctx.beginPath();
    for (const [x, y, dx, dy] of [
      [i, i, 1, 1],
      [w - i, i, -1, 1],
      [i, h - i, 1, -1],
      [w - i, h - i, -1, -1],
    ]) {
      ctx.moveTo(x + dx * L, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + dy * L);
    }
    ctx.stroke();
  } else if (t === 'contact') {
    ctx.fillStyle = '#ECE7DC';
    for (let x = 14; x < w - 20; x += 30) {
      ctx.beginPath();
      ctx.roundRect(x, 9, 16, 12, 2);
      ctx.roundRect(x, h - 21, 16, 12, 2);
      ctx.fill();
    }
    ctx.fillStyle = '#A3E635';
    ctx.font = '700 12px "Courier New", monospace';
    ctx.save();
    ctx.translate(26, h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.fillText('OUR.SHOOTS  ▸ 24A', 0, 0);
    ctx.restore();
    // Grease-pencil circle marking the pick, as on a real contact sheet.
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.9)';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.ellipse(w - 64, 64, 44, 32, -0.3, 0.2, Math.PI * 2.05);
    ctx.stroke();
  }
  ctx.restore();
}


const LEGACY: Array<[LegacyId, string, string, string, string, number]> = [
  ['seoul', 'Seoul Clean', '#FFFFFF', '#1F2335', '#6B7085', 0],
  ['film', 'Film 35mm', '#121212', '#F5F5F5', '#FF8A1F', 0],
  ['scrapbook', 'Scrapbook', '#E7D3B8', '#3B2F2F', '#6B5444', 2],
  ['editorial', 'Editorial', '#ECE7DC', '#161614', '#3F6212', 0],
  ['noir', 'Lime Noir', '#141412', '#F2EFE6', '#A3E635', 0],
  ['contact', 'Contact Sheet', '#111111', '#F2EFE6', '#A3E635', 0],
];

const klasik: StyleDef[] = LEGACY.map(([id, label, paper, ink, muted, photoRadius]) => ({
  id,
  label,
  category: 'klasik',
  paper,
  ink,
  muted,
  photoRadius,
  background: (ctx, w, h) => legacyBackground(ctx, id, w, h),
  decorate: (ctx, w, h) => legacyDecorate(ctx, id, w, h),
}));

/** WCAG relative luminance of #RRGGBB */
export function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Plain color style; text is black or white, whichever reads better. */
export function solidStyle(id: string, label: string, paper: string): StyleDef {
  const dark = (luminance(paper) + 0.05) / 0.05 >= 1.05 / (luminance(paper) + 0.05);
  const ink = dark ? '#000000' : '#FFFFFF'; // pure black: max(black, white) contrast is always >= 4.58
  return {
    id,
    label,
    category: 'polos',
    paper,
    ink,
    muted: ink,
    photoRadius: 0,
    background: (ctx, w, h) => {
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, w, h);
    },
    decorate: () => {},
  };
}

// ---------- style factories ----------

type Spec = Omit<StyleDef, 'background' | 'decorate' | 'photoRadius'> & {
  photoRadius?: number;
  background: Paint;
  decorate?: Paint;
};

const def = (s: Spec): StyleDef => ({ photoRadius: 0, decorate: () => {}, ...s });

const POLOS: Array<[string, string, string]> = [
  ['sky', 'Langit', '#E3F2FD'],
  ['mint', 'Mint', '#E8F5E9'],
  ['butter', 'Butter', '#FFF8E1'],
  ['cream', 'Krem', '#F5EFE6'],
  ['navy', 'Navy', '#1E2A44'],
  ['black', 'Hitam', '#111111'],
];

const polos = POLOS.map(([id, label, paper]) => solidStyle(`solid-${id}`, label, paper));

export function loadStyleArt(id: string): Promise<void> {
  const st = getStyle(id);
  return loadArt(st.art ?? [], st.fonts, st.images);
}

export const STYLES: StyleDef[] = [...klasik, ...polos, ...patternStyles, ...stickerStyles, ...conceptStyles, ...shapeStyles];

const BY_ID = new Map(STYLES.map((st) => [st.id, st]));

/** Registered style, `solid:#RRGGBB` own color, or seoul for anything unknown (e.g. an old saved id). */
export function getStyle(id: string): StyleDef {
  const hit = BY_ID.get(id);
  if (hit) return hit;
  const m = /^solid:(#[0-9a-fA-F]{6})$/.exec(id);
  if (m) return solidStyle(id, 'Warna sendiri', m[1].toUpperCase());
  return BY_ID.get('seoul')!;
}
