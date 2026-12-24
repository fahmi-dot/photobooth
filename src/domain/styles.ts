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

type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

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
};

type LegacyId = 'seoul' | 'film' | 'scrapbook' | 'editorial' | 'noir' | 'contact';

// Deterministic pseudo-random so the same session always renders the same paper texture/edges.
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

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

// ---------- drawing primitives (no ctx.scale: keep to calls every canvas and the test stub have) ----------

const TAU = Math.PI * 2;

function fill(ctx: CanvasRenderingContext2D, color: string, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

function vGradient(ctx: CanvasRenderingContext2D, top: string, bottom: string, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** heart centered on x, top at y, size s */
function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.closePath();
  ctx.fill();
}

function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, points = 5, inner = 0.45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const rad = i % 2 ? r * inner : r;
    const a = (i * Math.PI) / points - Math.PI / 2;
    if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
    else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  ctx.closePath();
  ctx.fill();
}

/** four-point twinkle */
function sparkle(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.closePath();
  ctx.fill();
}

function dot(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

function flower(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, petal: string, center: string) {
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(a) * r * 0.55, cy + Math.sin(a) * r * 0.55, r * 0.45, r * 0.25, a, 0, TAU);
    ctx.fill();
  }
  ctx.fillStyle = center;
  dot(ctx, cx, cy, r * 0.28);
}

function cloud(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number) {
  ctx.beginPath();
  ctx.arc(cx - s * 0.35, cy, s * 0.3, 0, TAU);
  ctx.arc(cx, cy - s * 0.15, s * 0.4, 0, TAU);
  ctx.arc(cx + s * 0.38, cy, s * 0.28, 0, TAU);
  ctx.fill();
  ctx.fillRect(cx - s * 0.35, cy, s * 0.73, s * 0.3);
}

function bow(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string, knot: string) {
  ctx.fillStyle = color;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.bezierCurveTo(cx + dir * s * 0.6, cy - s * 0.5, cx + dir * s * 0.75, cy + s * 0.45, cx, cy);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + dir * s * 0.3, cy + s * 0.7);
    ctx.lineTo(cx + dir * s * 0.12, cy + s * 0.62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = knot;
  dot(ctx, cx, cy, s * 0.12);
}

function snowflake(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6;
    const ex = cx + Math.cos(a) * r;
    const ey = cy + Math.sin(a) * r;
    ctx.moveTo(cx, cy);
    ctx.lineTo(ex, ey);
    const bx = cx + Math.cos(a) * r * 0.6;
    const by = cy + Math.sin(a) * r * 0.6;
    for (const d of [-0.6, 0.6]) {
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + d) * r * 0.3, by + Math.sin(a + d) * r * 0.3);
    }
  }
  ctx.stroke();
}

function balloon(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 1.2);
  ctx.bezierCurveTo(cx - r * 0.3, cy + r * 1.8, cx + r * 0.3, cy + r * 2.2, cx, cy + r * 2.8);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r, r * 1.2, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.35, cy - r * 0.45, r * 0.18, r * 0.3, -0.5, 0, TAU);
  ctx.fill();
}

function ketupat(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, body: string, line: string) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = body;
  ctx.fillRect(-s / 2, -s / 2, s, s);
  ctx.strokeStyle = line;
  ctx.lineWidth = Math.max(1, s * 0.06);
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    const p = -s / 2 + (s * i) / 3;
    ctx.moveTo(p, -s / 2);
    ctx.lineTo(p, s / 2);
    ctx.moveTo(-s / 2, p);
    ctx.lineTo(s / 2, p);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = line;
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.7);
  ctx.lineTo(cx - s * 0.2, cy + s * 1.2);
  ctx.moveTo(cx, cy + s * 0.7);
  ctx.lineTo(cx + s * 0.2, cy + s * 1.2);
  ctx.stroke();
}

/** the four corners, inset by m, as [x, y, sx, sy] where sx/sy point inward */
const corners = (w: number, h: number, m: number): Array<[number, number, number, number]> => [
  [m, m, 1, 1],
  [w - m, m, -1, 1],
  [m, h - m, 1, -1],
  [w - m, h - m, -1, -1],
];

/** ornament size base: wide canvases (grid 1384, LDR 1180) keep strip-sized ornaments instead of covering photos */
const unit = (w: number) => Math.min(w, 720);

/** spots down both sides of tall frames, alternating left/right, between the corners */
const sideSpots = (w: number, h: number, inset: number): Array<[number, number, number]> => {
  const out: Array<[number, number, number]> = [];
  for (let y = h * 0.22, i = 0; y < h * 0.82; y += Math.max(260, w * 0.55), i++) {
    out.push(i % 2 ? [w - inset, y, -1] : [inset, y, 1]);
  }
  return out;
};

// ---------- background patterns ----------

function gingham(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, band: string) {
  fill(ctx, base, w, h);
  const step = 28;
  ctx.fillStyle = band;
  for (let x = 0; x < w; x += step * 2) ctx.fillRect(x, 0, step, h);
  for (let y = 0; y < h; y += step * 2) ctx.fillRect(0, y, w, step);
}

function polka(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string, r = 6, step = 34) {
  fill(ctx, base, w, h);
  ctx.fillStyle = color;
  for (let row = 0, y = step / 2; y < h + step; y += step, row++) {
    for (let x = row % 2 ? step : step / 2; x < w + step; x += step) dot(ctx, x, y, r);
  }
}

function diagonalStripes(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string) {
  fill(ctx, base, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 14;
  ctx.beginPath();
  for (let x = -h; x < w; x += 34) {
    ctx.moveTo(x, h);
    ctx.lineTo(x + h, 0);
  }
  ctx.stroke();
}

function checker(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string, size = 30) {
  fill(ctx, base, w, h);
  ctx.fillStyle = color;
  for (let y = 0, r = 0; y < h; y += size, r++) {
    for (let x = (r % 2) * size; x < w; x += size * 2) ctx.fillRect(x, y, size, size);
  }
}

function motifGrid(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  base: string,
  color: string,
  draw: (x: number, y: number) => void,
  step = 52,
) {
  fill(ctx, base, w, h);
  ctx.fillStyle = color;
  for (let row = 0, y = step / 2; y < h + step; y += step, row++) {
    for (let x = row % 2 ? step : step / 2; x < w + step; x += step) draw(x, y);
  }
}

// ---------- style factories ----------

type Spec = Omit<StyleDef, 'background' | 'decorate' | 'photoRadius'> & {
  photoRadius?: number;
  background: Paint;
  decorate?: Paint;
};

const def = (s: Spec): StyleDef => ({ photoRadius: 0, decorate: () => {}, ...s });

const POLOS: Array<[string, string, string]> = [
  ['blush', 'Blush', '#FCE4EC'],
  ['lavender', 'Lavender', '#EDE7F6'],
  ['sky', 'Langit', '#E3F2FD'],
  ['mint', 'Mint', '#E8F5E9'],
  ['butter', 'Butter', '#FFF8E1'],
  ['peach', 'Peach', '#FFE9D6'],
  ['cream', 'Krem', '#F5EFE6'],
  ['sand', 'Pasir', '#E9DCC9'],
  ['navy', 'Navy', '#1E2A44'],
  ['black', 'Hitam', '#111111'],
];

const polos = POLOS.map(([id, label, paper]) => solidStyle(`solid-${id}`, label, paper));

const pola: StyleDef[] = [
  def({ id: 'gingham-pink', label: 'Gingham Pink', category: 'pola', paper: '#FFE4EC', ink: '#3A1F2B', muted: '#8A2D52', photoRadius: 6,
    background: (c, w, h) => gingham(c, w, h, '#FFE4EC', 'rgba(244, 114, 182, 0.22)') }),
  def({ id: 'gingham-blue', label: 'Gingham Biru', category: 'pola', paper: '#E4F0FF', ink: '#10243F', muted: '#1E4E8C', photoRadius: 6,
    background: (c, w, h) => gingham(c, w, h, '#E4F0FF', 'rgba(96, 165, 250, 0.22)') }),
  def({ id: 'gingham-sage', label: 'Gingham Sage', category: 'pola', paper: '#EAF3E6', ink: '#1E3320', muted: '#3D6B37', photoRadius: 6,
    background: (c, w, h) => gingham(c, w, h, '#EAF3E6', 'rgba(134, 176, 120, 0.25)') }),
  def({ id: 'gingham-red', label: 'Piknik', category: 'pola', paper: '#FFFFFF', ink: '#3B0D0D', muted: '#A11D1D', photoRadius: 6,
    background: (c, w, h) => gingham(c, w, h, '#FFFFFF', 'rgba(220, 38, 38, 0.18)') }),
  def({ id: 'polka-pink', label: 'Polka Pink', category: 'pola', paper: '#F9C9D9', ink: '#3A1F2B', muted: '#6B1D3D', photoRadius: 6,
    background: (c, w, h) => polka(c, w, h, '#F9C9D9', 'rgba(255, 255, 255, 0.8)') }),
  def({ id: 'polka-mint', label: 'Polka Mint', category: 'pola', paper: '#CDEFE1', ink: '#12352A', muted: '#1A5C44', photoRadius: 6,
    background: (c, w, h) => polka(c, w, h, '#CDEFE1', 'rgba(255, 255, 255, 0.8)') }),
  def({ id: 'polka-butter', label: 'Polka Kuning', category: 'pola', paper: '#FFF1B8', ink: '#3A2A05', muted: '#7A4F00', photoRadius: 6,
    background: (c, w, h) => polka(c, w, h, '#FFF1B8', 'rgba(245, 158, 11, 0.35)', 5, 30) }),
  def({ id: 'polka-black', label: 'Polka Hitam', category: 'pola', paper: '#151515', ink: '#F5F5F5', muted: '#F9A8D4', photoRadius: 6,
    background: (c, w, h) => polka(c, w, h, '#151515', 'rgba(245, 245, 245, 0.3)', 4, 30) }),
  def({ id: 'stripe-candy', label: 'Garis Permen', category: 'pola', paper: '#FFF5F8', ink: '#3A1F2B', muted: '#9D174D', photoRadius: 6,
    background: (c, w, h) => diagonalStripes(c, w, h, '#FFF5F8', 'rgba(249, 168, 212, 0.4)') }),
  def({ id: 'stripe-sky', label: 'Garis Langit', category: 'pola', paper: '#F0F8FF', ink: '#10243F', muted: '#1D4ED8', photoRadius: 6,
    background: (c, w, h) => diagonalStripes(c, w, h, '#F0F8FF', 'rgba(147, 197, 253, 0.4)') }),
  def({ id: 'checker-mono', label: 'Kotak Mono', category: 'pola', paper: '#F5F1E8', ink: '#1A1A1A', muted: '#555555',
    background: (c, w, h) => checker(c, w, h, '#F5F1E8', 'rgba(26, 26, 26, 0.08)') }),
  def({ id: 'checker-lavender', label: 'Kotak Lavender', category: 'pola', paper: '#EEE8FF', ink: '#23194A', muted: '#5B3FC4', photoRadius: 6,
    background: (c, w, h) => checker(c, w, h, '#EEE8FF', 'rgba(167, 139, 250, 0.2)') }),
  def({ id: 'hearts-rose', label: 'Hujan Hati', category: 'pola', paper: '#FFE9EE', ink: '#4A1020', muted: '#9F1239', photoRadius: 6,
    background: (c, w, h) => motifGrid(c, w, h, '#FFE9EE', 'rgba(251, 113, 133, 0.3)', (x, y) => heart(c, x, y - 9, 18)) }),
  def({ id: 'stars-navy', label: 'Langit Bintang', category: 'pola', paper: '#1B2545', ink: '#FFFFFF', muted: '#FDE68A',
    background: (c, w, h) => motifGrid(c, w, h, '#1B2545', 'rgba(253, 230, 138, 0.75)', (x, y) => star(c, x, y, 7), 46) }),
];

const manis: StyleDef[] = [
  def({ id: 'love-corners', label: 'Love Love', category: 'manis', paper: '#FFF0F4', ink: '#4A1020', muted: '#9F1239', photoRadius: 10,
    background: (c, w, h) => fill(c, '#FFF0F4', w, h),
    decorate: (c, w, h) => {
      const s = unit(w) * 0.1;
      for (const [x, y, sx, sy] of corners(w, h, 14)) {
        c.fillStyle = '#F472B6';
        heart(c, x + sx * s * 0.5, y + (sy > 0 ? -s * 0.1 : -s), s * 1.1);
        c.fillStyle = '#FB7185';
        heart(c, x + sx * s * 1.4, y + (sy > 0 ? s * 0.25 : -s * 0.85), s * 0.6);
      }
      for (const [x, y] of sideSpots(w, h, 22)) {
        c.fillStyle = '#F9A8D4';
        heart(c, x, y, s * 0.7);
      }
    } }),
  def({ id: 'ribbon', label: 'Pita', category: 'manis', paper: '#FDF2F8', ink: '#3A1F2B', muted: '#9D174D', photoRadius: 10,
    background: (c, w, h) => {
      fill(c, '#FDF2F8', w, h);
      c.strokeStyle = 'rgba(244, 114, 182, 0.5)';
      c.lineWidth = 3;
      c.setLineDash([10, 8]);
      c.strokeRect(12, 12, w - 24, h - 24);
      c.setLineDash([]);
    },
    decorate: (c, w, h) => {
      const s = unit(w) * 0.15;
      bow(c, w / 2, 20, s, '#F472B6', '#DB2777');
      bow(c, 30, h - 40, s * 0.6, '#F9A8D4', '#EC4899');
      bow(c, w - 30, h - 40, s * 0.6, '#F9A8D4', '#EC4899');
      for (const [x, y] of sideSpots(w, h, 24)) bow(c, x, y, s * 0.5, '#F9A8D4', '#EC4899');
    } }),
  def({ id: 'cloud-sky', label: 'Awan', category: 'manis', paper: '#DDEEFF', ink: '#10243F', muted: '#1E4E8C', photoRadius: 10,
    background: (c, w, h) => vGradient(c, '#CFE8FF', '#EEF6FF', w, h),
    decorate: (c, w, h) => {
      const s = unit(w) * 0.2;
      c.fillStyle = '#FDE047';
      dot(c, w - s * 0.55, s * 0.5, s * 0.38);
      c.fillStyle = '#FFFFFF';
      cloud(c, s * 0.7, s * 0.4, s);
      cloud(c, w - s * 1.3, s * 0.85, s * 0.6);
      cloud(c, s * 0.75, h - s * 0.4, s * 0.8);
      cloud(c, w - s * 0.8, h - s * 0.3, s * 1.1);
      for (const [x, y, side] of sideSpots(w, h, 0)) cloud(c, x + side * s * 0.15, y, s * 0.55);
    } }),
  def({ id: 'daisy', label: 'Daisy', category: 'manis', paper: '#FFFBEA', ink: '#2F2A12', muted: '#6B5B12', photoRadius: 10,
    background: (c, w, h) => fill(c, '#FFFBEA', w, h),
    decorate: (c, w, h) => {
      const r = unit(w) * 0.075;
      for (const [x, y, sx, sy] of corners(w, h, 20)) {
        flower(c, x + sx * 6, y + sy * 6, r, '#FFFFFF', '#FACC15');
        flower(c, x + sx * r * 1.9, y + sy * r * 0.3, r * 0.6, '#FDE68A', '#F59E0B');
      }
      for (const [x, y] of sideSpots(w, h, 30)) flower(c, x, y, r * 0.7, '#FFFFFF', '#FACC15');
    } }),
  def({ id: 'sparkle-lilac', label: 'Kilau', category: 'manis', paper: '#F3EAFE', ink: '#2E1A4F', muted: '#6D28D9', photoRadius: 10,
    background: (c, w, h) => vGradient(c, '#E9E1FF', '#FCE7F3', w, h),
    decorate: (c, w, h) => {
      const rnd = seeded(23);
      const n = Math.round((w + h) / 40);
      for (let i = 0; i < n; i++) {
        const edge = i % 4;
        const x = edge < 2 ? rnd() * w : edge === 2 ? rnd() * 34 : w - rnd() * 34;
        const y = edge === 0 ? rnd() * 34 : edge === 1 ? h - rnd() * 34 : rnd() * h;
        c.fillStyle = i % 3 ? '#FFFFFF' : '#FBBF24';
        sparkle(c, x, y, 8 + rnd() * 16);
      }
    } }),
];

const vintage: StyleDef[] = [
  def({ id: 'polaroid', label: 'Polaroid', category: 'vintage', paper: '#FAF8F3', ink: '#2A2A2A', muted: '#666666',
    background: (c, w, h) => {
      fill(c, '#FAF8F3', w, h);
      const rnd = seeded(5);
      c.fillStyle = 'rgba(0, 0, 0, 0.035)';
      for (let i = 0; i < (w * h) / 2500; i++) c.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);
    },
    decorate: (c, w, h) => {
      c.strokeStyle = 'rgba(0, 0, 0, 0.12)';
      c.lineWidth = 2;
      c.strokeRect(1, 1, w - 2, h - 2);
    } }),
  def({ id: 'stamp', label: 'Perangko', category: 'vintage', paper: '#F3E9D2', ink: '#3B2A14', muted: '#7A4E1D',
    background: (c, w, h) => {
      fill(c, '#B9A27E', w, h);
      c.fillStyle = '#F3E9D2';
      c.fillRect(10, 10, w - 20, h - 20);
      c.fillStyle = '#B9A27E';
      for (let x = 10; x <= w - 10; x += 16) {
        dot(c, x, 10, 5);
        dot(c, x, h - 10, 5);
      }
      for (let y = 10; y <= h - 10; y += 16) {
        dot(c, 10, y, 5);
        dot(c, w - 10, y, 5);
      }
    },
    decorate: (c, w) => {
      c.strokeStyle = 'rgba(122, 78, 29, 0.55)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.arc(w - 64, 54, 30, 0, TAU);
      c.stroke();
      c.beginPath();
      for (let i = 0; i < 3; i++) {
        const y = 44 + i * 10;
        c.moveTo(w - 150, y);
        // postmark wave
        for (let x = w - 150; x < w - 96; x += 9) {
          c.quadraticCurveTo(x + 2.25, y - 4, x + 4.5, y);
          c.quadraticCurveTo(x + 6.75, y + 4, x + 9, y);
        }
      }
      c.stroke();
    } }),
  def({ id: 'kraft-tape', label: 'Kraft & Selotip', category: 'vintage', paper: '#D9B98C', ink: '#2E1F0E', muted: '#5C3A12', photoRadius: 2,
    background: (c, w, h) => {
      fill(c, '#D9B98C', w, h);
      const rnd = seeded(9);
      c.fillStyle = 'rgba(92, 58, 18, 0.12)';
      for (let i = 0; i < (w * h) / 1800; i++) dot(c, rnd() * w, rnd() * h, 0.5 + rnd());
    },
    decorate: (c, w, h) => {
      const tapes: Array<[number, number, number, string]> = [
        [34, 30, -0.7, 'rgba(249, 168, 212, 0.75)'],
        [w - 34, 30, 0.7, 'rgba(134, 239, 172, 0.75)'],
        [34, h - 30, 0.7, 'rgba(147, 197, 253, 0.75)'],
        [w - 34, h - 30, -0.7, 'rgba(253, 224, 71, 0.75)'],
      ];
      for (const [x, y, rot, color] of tapes) {
        c.save();
        c.translate(x, y);
        c.rotate(rot);
        c.fillStyle = color;
        const tw = unit(w) * 0.13;
        c.fillRect(-tw, -tw * 0.27, tw * 2, tw * 0.54);
        c.fillStyle = 'rgba(255, 255, 255, 0.35)';
        for (let i = -tw + 4; i < tw; i += 12) c.fillRect(i, -tw * 0.27, 5, tw * 0.54);
        c.restore();
      }
    } }),
  def({ id: 'sunburst', label: 'Retro Sunburst', category: 'vintage', paper: '#FFE8C7', ink: '#3A1E05', muted: '#9A3412',
    background: (c, w, h) => {
      fill(c, '#FFE8C7', w, h);
      c.fillStyle = 'rgba(251, 146, 60, 0.25)';
      const cx = w / 2;
      const cy = h * 1.05;
      const R = Math.hypot(w, h) * 1.1;
      for (let i = 0; i < 24; i += 2) {
        const a0 = Math.PI + (i * Math.PI) / 24;
        const a1 = Math.PI + ((i + 1) * Math.PI) / 24;
        c.beginPath();
        c.moveTo(cx, cy);
        c.lineTo(cx + Math.cos(a0) * R, cy + Math.sin(a0) * R);
        c.lineTo(cx + Math.cos(a1) * R, cy + Math.sin(a1) * R);
        c.closePath();
        c.fill();
      }
    } }),
];

const musiman: StyleDef[] = [
  def({ id: 'natal', label: 'Natal', category: 'musiman', paper: '#14532D', ink: '#FFFFFF', muted: '#FDE68A',
    background: (c, w, h) => fill(c, '#14532D', w, h),
    decorate: (c, w, h) => {
      const rnd = seeded(31);
      const n = Math.round(h / 60);
      for (let i = 0; i < n; i++) {
        const side = i % 2;
        snowflake(c, side ? w - 18 - rnd() * 10 : 18 + rnd() * 10, 40 + rnd() * (h - 80), 9 + rnd() * 9, 'rgba(255, 255, 255, 0.85)');
      }
      const k = unit(w) / 360;
      for (const [x, y] of corners(w, h, 26 * k)) {
        c.fillStyle = '#16A34A';
        c.beginPath();
        c.ellipse(x - 9 * k, y, 14 * k, 7 * k, -0.6, 0, TAU);
        c.ellipse(x + 9 * k, y, 14 * k, 7 * k, 0.6, 0, TAU);
        c.fill();
        c.fillStyle = '#DC2626';
        dot(c, x - 4 * k, y + 3 * k, 6 * k);
        dot(c, x + 5 * k, y + 5 * k, 6 * k);
      }
    } }),
  def({ id: 'lebaran', label: 'Lebaran', category: 'musiman', paper: '#064E3B', ink: '#FFFFFF', muted: '#FCD34D',
    background: (c, w, h) => {
      fill(c, '#064E3B', w, h);
      c.strokeStyle = 'rgba(252, 211, 77, 0.55)';
      c.lineWidth = 1.5;
      c.beginPath();
      for (let x = 0; x < w; x += 16) {
        c.moveTo(x, 8);
        c.lineTo(x + 8, 0);
        c.lineTo(x + 16, 8);
        c.moveTo(x, h - 8);
        c.lineTo(x + 8, h);
        c.lineTo(x + 16, h - 8);
      }
      c.stroke();
    },
    decorate: (c, w, h) => {
      const s = unit(w) * 0.085;
      ketupat(c, s * 0.9, s * 0.8, s, '#65A30D', '#FCD34D');
      ketupat(c, w - s * 0.9, s * 0.8, s, '#65A30D', '#FCD34D');
      for (const [x, y] of sideSpots(w, h, s * 0.45)) ketupat(c, x, y, s * 0.55, '#65A30D', '#FCD34D');
      const m = unit(w) * 0.045;
      c.fillStyle = '#FCD34D';
      c.beginPath();
      c.arc(w - m * 1.6, h - m * 1.4, m, 0, TAU);
      c.fill();
      c.fillStyle = '#064E3B';
      c.beginPath();
      c.arc(w - m * 1.2, h - m * 1.7, m * 0.85, 0, TAU);
      c.fill();
      c.fillStyle = '#FCD34D';
      star(c, m * 1.6, h - m * 1.4, m * 0.5);
    } }),
  def({ id: 'ulang-tahun', label: 'Ulang Tahun', category: 'musiman', paper: '#FFF7ED', ink: '#3A1E05', muted: '#C2410C', photoRadius: 8,
    background: (c, w, h) => {
      fill(c, '#FFF7ED', w, h);
      const rnd = seeded(41);
      const colors = ['#F472B6', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA'];
      for (let i = 0; i < (w * h) / 4000; i++) {
        c.save();
        c.translate(rnd() * w, rnd() * h);
        c.rotate(rnd() * Math.PI);
        c.fillStyle = colors[i % colors.length];
        c.fillRect(-4, -2, 8, 4);
        c.restore();
      }
    },
    decorate: (c, w, h) => {
      const r = unit(w) * 0.055;
      balloon(c, 26, h - r * 4.2, r, '#F472B6');
      balloon(c, 26 + r * 1.5, h - r * 3.6, r * 0.85, '#60A5FA');
      balloon(c, w - 26, h - r * 4.2, r, '#FBBF24');
      balloon(c, w - 26 - r * 1.5, h - r * 3.6, r * 0.85, '#34D399');
    } }),
  def({ id: 'valentine', label: 'Valentine', category: 'musiman', paper: '#9F1239', ink: '#FFFFFF', muted: '#FECDD3', photoRadius: 10,
    background: (c, w, h) => motifGrid(c, w, h, '#9F1239', 'rgba(254, 205, 211, 0.22)', (x, y) => heart(c, x, y - 10, 20), 60),
    decorate: (c, w, h) => {
      c.fillStyle = '#FFFFFF';
      const s = unit(w) * 0.075;
      heart(c, w / 2, 4, s);
      c.fillStyle = '#FDA4AF';
      heart(c, w / 2 - s * 1.1, s * 0.3, s * 0.55);
      heart(c, w / 2 + s * 1.1, s * 0.3, s * 0.55);
      for (const [x, y] of sideSpots(w, h, 20)) heart(c, x, y, s * 0.6);
    } }),
];

// ---------- illustrated frames: Pixabay art (public/frames/art, see SOURCES.json) placed around the photos ----------

export type ArtSpot = {
  src: string;
  /** tl/tr/bl/br corners, t/b centered edges, side = repeated down both sides of tall frames */
  at: 'tl' | 'tr' | 'bl' | 'br' | 't' | 'b' | 'side';
  /** width as a fraction of the ornament unit (strip width, capped at 720) */
  size: number;
  /** offsets as a fraction of the unit; negative bleeds off the edge */
  dx?: number;
  dy?: number;
  rot?: number;
  flip?: boolean;
};

const artCache = new Map<string, HTMLImageElement | null>();
const artUrl = (src: string) => `/frames/art/${src}.webp`;

/** Load a style's art before drawing it; a missing file is skipped, never blocks (3 s cap). */
export function loadStyleArt(id: string): Promise<void> {
  const srcs = [...new Set((getStyle(id).art ?? []).map((a) => a.src))].filter((src) => !artCache.has(src));
  if (srcs.length === 0 || typeof Image === 'undefined') return Promise.resolve();
  const each = srcs.map(
    (src) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = () => {
          artCache.set(src, img);
          resolve();
        };
        img.onerror = () => {
          artCache.set(src, null);
          resolve();
        };
        img.src = artUrl(src);
      }),
  );
  return Promise.race([Promise.all(each).then(() => {}), new Promise<void>((r) => setTimeout(r, 3000))]);
}

function drawArt(ctx: CanvasRenderingContext2D, spots: ArtSpot[], w: number, h: number) {
  const u = unit(w);
  for (const spot of spots) {
    const img = artCache.get(spot.src);
    if (!img) continue;
    const sw = u * spot.size;
    const sh = (sw * img.naturalHeight) / Math.max(1, img.naturalWidth);
    const dx = (spot.dx ?? 0) * u;
    const dy = (spot.dy ?? 0) * u;
    const places: Array<[number, number, boolean]> =
      spot.at === 'side'
        ? sideSpots(w, h, 0).map(([x, y, dir]) => [dir > 0 ? dx : w - sw - dx, y - sh / 2 + dy, dir < 0])
        : [
            [
              spot.at === 'tl' || spot.at === 'bl' ? dx : spot.at === 't' || spot.at === 'b' ? (w - sw) / 2 + dx : w - sw - dx,
              spot.at === 'tl' || spot.at === 'tr' || spot.at === 't' ? dy : h - sh - dy,
              false,
            ],
          ];
    for (const [x, y, mirrorSide] of places) {
      ctx.save();
      ctx.translate(x + sw / 2, y + sh / 2);
      if (spot.rot) ctx.rotate((spot.rot * Math.PI) / 180);
      ctx.drawImage(img, spot.flip !== mirrorSide ? sw / 2 : -sw / 2, -sh / 2, spot.flip !== mirrorSide ? -sw : sw, sh);
      ctx.restore();
    }
  }
}

type ArtSpec = Omit<StyleDef, 'decorate' | 'photoRadius' | 'art'> & { photoRadius?: number; art: ArtSpot[] };

const artStyle = (s: ArtSpec): StyleDef => ({
  photoRadius: 10,
  ...s,
  decorate: (c, w, h) => drawArt(c, s.art, w, h),
});

const bgOf = (id: string): Paint => [...pola, ...vintage, ...musiman].find((st) => st.id === id)!.background;
const plain = (color: string): Paint => (c, w, h) => fill(c, color, w, h);

const illustrated: StyleDef[] = [
  // Casual
  artStyle({ id: 'kawaii-day', label: 'Kawaii Day', category: 'casual', paper: '#EEE8FF', ink: '#2E1A4F', muted: '#5B3FC4', background: plain('#EEE8FF'),
    art: [{ src: 'rainbow', at: 't', size: 0.46, dy: -0.01 }, { src: 'kitty', at: 'bl', size: 0.34, dx: -0.02, dy: -0.01 }, { src: 'bunny', at: 'br', size: 0.26, dx: -0.01, dy: -0.01 }, { src: 'kitty-unicorn', at: 'side', size: 0.22, dx: -0.03 }] }),
  artStyle({ id: 'strawberry-milk', label: 'Strawberry Milk', category: 'casual', paper: '#FFE4EC', ink: '#3A1F2B', muted: '#8A2D52', background: bgOf('gingham-pink'),
    art: [{ src: 'strawberry-2', at: 'tr', size: 0.28, dx: -0.03, dy: -0.03, rot: 12 }, { src: 'strawberry-1', at: 'side', size: 0.2, dx: -0.04 }, { src: 'bear-cake', at: 'bl', size: 0.36, dx: -0.02, dy: -0.01 }, { src: 'strawberry-cut', at: 'br', size: 0.22, dy: 0.01 }] }),
  artStyle({ id: 'sunny-sky', label: 'Langit Cerah', category: 'casual', paper: '#DDEEFF', ink: '#10243F', muted: '#1E4E8C', background: (c, w, h) => vGradient(c, '#CFE8FF', '#F2F8FF', w, h),
    art: [{ src: 'sun-cute', at: 'tr', size: 0.3, dx: -0.04, dy: -0.04 }, { src: 'rainbow', at: 'bl', size: 0.4, dx: -0.04, dy: -0.01 }, { src: 'bird-robin', at: 'side', size: 0.2, dx: -0.02 }] }),
  artStyle({ id: 'ice-cream', label: 'Es Krim', category: 'casual', paper: '#CDEFE1', ink: '#12352A', muted: '#1A5C44', background: bgOf('polka-mint'),
    art: [{ src: 'icecream-pink', at: 'tl', size: 0.2, dx: -0.01, dy: -0.02, rot: -14 }, { src: 'icecream-straw', at: 'br', size: 0.22, dx: -0.01 }, { src: 'icecream-pink', at: 'side', size: 0.15, dx: -0.02 }] }),
  artStyle({ id: 'teddy', label: 'Teddy', category: 'casual', paper: '#FFF6EC', ink: '#3A2412', muted: '#8A4B12', background: plain('#FFF6EC'),
    art: [{ src: 'hearts-watercolor', at: 't', size: 0.3, dy: -0.02 }, { src: 'bear-cute', at: 'bl', size: 0.28, dx: -0.01 }, { src: 'bear-heart', at: 'br', size: 0.3, dx: -0.02 }, { src: 'heart-cute', at: 'side', size: 0.15, dx: -0.02 }] }),
  artStyle({ id: 'starry-night', label: 'Malam Bintang', category: 'casual', paper: '#1B2545', ink: '#FFFFFF', muted: '#FDE68A', background: bgOf('stars-navy'),
    art: [{ src: 'stars-moon', at: 'tr', size: 0.34, dx: -0.04, dy: -0.04 }, { src: 'stars-moon', at: 'bl', size: 0.3, dx: -0.04, flip: true }] }),
  artStyle({ id: 'birdies', label: 'Burung Kecil', category: 'casual', paper: '#EAF6FF', ink: '#10243F', muted: '#1E4E8C', background: plain('#EAF6FF'),
    art: [{ src: 'birds-love', at: 't', size: 0.42, dy: -0.02 }, { src: 'bird-robin', at: 'br', size: 0.22 }, { src: 'butterfly-blue', at: 'side', size: 0.17, dx: -0.02, rot: -12 }] }),
  artStyle({ id: 'picnic', label: 'Piknik', category: 'casual', paper: '#FFFFFF', ink: '#3B0D0D', muted: '#A11D1D', background: bgOf('gingham-red'),
    art: [{ src: 'strawberry-1', at: 'tl', size: 0.2, dx: -0.02, dy: -0.03, rot: -18 }, { src: 'sunflower-spray', at: 'br', size: 0.32, dx: -0.03, dy: -0.02 }, { src: 'bear-cute', at: 'bl', size: 0.24 }] }),
  // Manis (lovely)
  artStyle({ id: 'love-bear', label: 'Love Bear', category: 'manis', paper: '#FFE9EE', ink: '#4A1020', muted: '#9F1239', background: bgOf('hearts-rose'),
    art: [{ src: 'heart-cute', at: 'tr', size: 0.24, dx: -0.01, dy: -0.02, rot: 10 }, { src: 'bear-heart', at: 'bl', size: 0.34, dx: -0.02 }, { src: 'hearts-watercolor', at: 'side', size: 0.18, dx: -0.03 }] }),
  artStyle({ id: 'heart-wreath', label: 'Karangan Hati', category: 'manis', paper: '#FFF0F4', ink: '#4A1020', muted: '#9F1239', background: plain('#FFF0F4'),
    art: [{ src: 'heart-wreath', at: 'tr', size: 0.3, dx: -0.08, dy: -0.08 }, { src: 'heart-love-pot', at: 'br', size: 0.22, dx: 0.01 }, { src: 'bow-polka', at: 'tl', size: 0.22, dx: -0.02, dy: -0.01, rot: -15 }] }),
  artStyle({ id: 'pretty-bow', label: 'Pita Cantik', category: 'manis', paper: '#FFF5F8', ink: '#3A1F2B', muted: '#9D174D', background: bgOf('stripe-candy'),
    art: [{ src: 'bow-polka', at: 't', size: 0.34, dy: -0.04 }, { src: 'bow-red', at: 'side', size: 0.18, dx: -0.03, rot: 10 }, { src: 'bow-pastel', at: 'b', size: 0.3, dy: -0.02 }] }),
  artStyle({ id: 'sakura', label: 'Sakura', category: 'manis', paper: '#FFF1F5', ink: '#4A1020', muted: '#9F1239', background: plain('#FFF1F5'),
    art: [{ src: 'sakura-branch', at: 'tl', size: 0.58, dx: -0.08, dy: -0.04 }, { src: 'sakura-branch-bird', at: 'br', size: 0.55, dx: -0.06, dy: -0.02, flip: true }, { src: 'butterfly-monarch', at: 'side', size: 0.14, dx: -0.01, rot: 15 }] }),
  artStyle({ id: 'butterfly-garden', label: 'Kupu-kupu', category: 'manis', paper: '#F3EEFF', ink: '#2E1A4F', muted: '#6D28D9', background: plain('#F3EEFF'),
    art: [{ src: 'butterfly-blue', at: 'tr', size: 0.24, dx: -0.02, dy: -0.03, rot: 18 }, { src: 'butterfly-monarch', at: 'bl', size: 0.22, dx: -0.01, rot: -12 }, { src: 'floral-violet', at: 'side', size: 0.2, dx: -0.04 }] }),
  // Elegan
  artStyle({ id: 'gold-floral', label: 'Gold Floral', category: 'elegan', paper: '#FBF8F2', ink: '#2A2416', muted: '#7A5A14', photoRadius: 0, background: plain('#FBF8F2'),
    art: [{ src: 'gold-floral', at: 'tl', size: 0.62, dx: -0.1, dy: -0.1 }, { src: 'gold-floral', at: 'br', size: 0.62, dx: -0.1, dy: -0.1, rot: 180 }] }),
  artStyle({ id: 'rose-garden', label: 'Mawar', category: 'elegan', paper: '#FDF3EF', ink: '#3A1515', muted: '#9F1239', photoRadius: 0, background: plain('#FDF3EF'),
    art: [{ src: 'rose-watercolor', at: 'tl', size: 0.3, dx: -0.04, dy: -0.04, rot: -20 }, { src: 'rose-watercolor', at: 'br', size: 0.32, dx: -0.04, dy: -0.03, flip: true, rot: 15 }, { src: 'leaf-sprig', at: 'side', size: 0.18, dx: -0.04 }] }),
  artStyle({ id: 'floral-wreath', label: 'Karangan Bunga', category: 'elegan', paper: '#FFFFFF', ink: '#2A2416', muted: '#7A4E1D', photoRadius: 0, background: plain('#FFFFFF'),
    art: [{ src: 'wreath-rose', at: 'tl', size: 0.3, dx: -0.08, dy: -0.08 }, { src: 'floral-pastel', at: 'side', size: 0.2, dx: -0.04 }, { src: 'floral-pastel', at: 'br', size: 0.24, dx: -0.02 }] }),
  artStyle({ id: 'botanical', label: 'Botanical', category: 'elegan', paper: '#F5F0E6', ink: '#1E3320', muted: '#3D6B37', photoRadius: 0, background: plain('#F5F0E6'),
    art: [{ src: 'leaf-green', at: 'tr', size: 0.4, dx: -0.04, dy: -0.03, rot: -20 }, { src: 'leaf-sprig', at: 'side', size: 0.22, dx: -0.05 }, { src: 'leaves-pastel', at: 'bl', size: 0.4, dx: -0.03, dy: -0.02 }] }),
  artStyle({ id: 'blush-floral', label: 'Blush Floral', category: 'elegan', paper: '#FDECEF', ink: '#4A1020', muted: '#9F1239', photoRadius: 0, background: plain('#FDECEF'),
    art: [{ src: 'floral-corner-pink', at: 'tr', size: 0.6, dx: -0.04, dy: -0.04 }, { src: 'floral-corner-pink', at: 'bl', size: 0.6, dx: -0.04, dy: -0.04, rot: 180 }, { src: 'floral-red', at: 'side', size: 0.18, dx: -0.04 }] }),
  // Musiman
  artStyle({ id: 'spring-tulip', label: 'Musim Semi', category: 'musiman', paper: '#F2FBEF', ink: '#1E3320', muted: '#3D6B37', background: plain('#F2FBEF'),
    art: [{ src: 'tulip-pink', at: 'bl', size: 0.26, dx: -0.01, dy: -0.01 }, { src: 'tulip-pink', at: 'br', size: 0.26, dx: -0.01, dy: -0.01, flip: true }, { src: 'butterfly-blue', at: 'tr', size: 0.2, dx: -0.01, dy: -0.02, rot: 15 }] }),
  artStyle({ id: 'sunflower', label: 'Bunga Matahari', category: 'musiman', paper: '#FFF8DC', ink: '#3A2A05', muted: '#7A4F00', background: plain('#FFF8DC'),
    art: [{ src: 'sunflower-corner', at: 'tl', size: 0.75, dx: -0.06, dy: -0.06 }, { src: 'sunflower-corner', at: 'br', size: 0.75, dx: -0.06, dy: -0.06, rot: 180 }, { src: 'sunflower-spray', at: 'side', size: 0.24, dx: -0.04 }] }),
  artStyle({ id: 'christmas-joy', label: 'Natal Ceria', category: 'musiman', paper: '#7F1D1D', ink: '#FFFFFF', muted: '#FDE68A', background: plain('#7F1D1D'),
    art: [{ src: 'holly', at: 'tl', size: 0.26, dx: -0.03, dy: -0.03 }, { src: 'christmas-bells', at: 'tr', size: 0.24, dx: -0.02, dy: -0.02 }, { src: 'ornament-bow', at: 'br', size: 0.22, dx: -0.01 }, { src: 'snowflake-ice', at: 'side', size: 0.14, dx: -0.02 }] }),
  artStyle({ id: 'winter', label: 'Musim Dingin', category: 'musiman', paper: '#E8F4FB', ink: '#10243F', muted: '#1E4E8C', background: plain('#E8F4FB'),
    art: [{ src: 'snowflake-ice', at: 'tr', size: 0.24, dx: -0.03, dy: -0.03 }, { src: 'snowflake-ice', at: 'bl', size: 0.2, dx: -0.02 }, { src: 'holly', at: 'br', size: 0.22, dx: -0.01 }, { src: 'snowflake-ice', at: 'side', size: 0.12, dx: -0.01 }] }),
  artStyle({ id: 'lebaran-lantern', label: 'Lentera Lebaran', category: 'musiman', paper: '#064E3B', ink: '#FFFFFF', muted: '#FCD34D', background: plain('#064E3B'),
    art: [{ src: 'lanterns', at: 'tr', size: 0.44, dx: -0.06, dy: -0.08 }, { src: 'lanterns', at: 'bl', size: 0.44, dx: -0.06, dy: -0.02 }] }),
  artStyle({ id: 'birthday-party', label: 'Pesta Ulang Tahun', category: 'musiman', paper: '#FFF7ED', ink: '#3A1E05', muted: '#C2410C', background: bgOf('ulang-tahun'),
    art: [{ src: 'balloons', at: 'tl', size: 0.3, dx: -0.04, dy: -0.02 }, { src: 'cake-tier', at: 'br', size: 0.26, dx: -0.01 }, { src: 'balloons-confetti', at: 'side', size: 0.2, dx: -0.04 }, { src: 'cake-pink', at: 'bl', size: 0.22 }] }),
  // Vintage
  artStyle({ id: 'lace', label: 'Renda', category: 'vintage', paper: '#F7F1E6', ink: '#2E1F0E', muted: '#6B4A1F', photoRadius: 0, background: plain('#F7F1E6'),
    art: [{ src: 'lace-floral', at: 't', size: 1, dy: -0.24 }, { src: 'lace-floral', at: 'b', size: 1, dy: -0.24, rot: 180 }] }),
  artStyle({ id: 'postcard', label: 'Kartu Pos', category: 'vintage', paper: '#F3E9D2', ink: '#3B2A14', muted: '#7A4E1D', photoRadius: 0, background: bgOf('stamp'),
    art: [{ src: 'stamp-sail', at: 'tr', size: 0.26, dx: 0.01, dy: 0.01, rot: 6 }, { src: 'stamp-postmark', at: 'bl', size: 0.34, dx: 0.02, dy: 0.02 }] }),
  artStyle({ id: 'retro-cassette', label: 'Kaset Retro', category: 'vintage', paper: '#FFE8C7', ink: '#3A1E05', muted: '#9A3412', photoRadius: 0, background: bgOf('sunburst'),
    art: [{ src: 'cassette', at: 'br', size: 0.34, dx: -0.03, dy: -0.01, rot: -10 }, { src: 'cassette', at: 'tl', size: 0.24, dx: -0.04, dy: -0.03, rot: 14 }] }),
];

export const STYLES: StyleDef[] = [...klasik, ...polos, ...pola, ...illustrated, ...manis, ...vintage, ...musiman];

const BY_ID = new Map(STYLES.map((st) => [st.id, st]));

/** Registered style, `solid:#RRGGBB` own color, or seoul for anything unknown (e.g. an old saved id). */
export function getStyle(id: string): StyleDef {
  const hit = BY_ID.get(id);
  if (hit) return hit;
  const m = /^solid:(#[0-9a-fA-F]{6})$/.exec(id);
  if (m) return solidStyle(id, 'Warna sendiri', m[1].toUpperCase());
  return BY_ID.get('seoul')!;
}
