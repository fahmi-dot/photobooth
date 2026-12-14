import type { CaptionFontStyle, EditState, FilterId, OutputFormat, PhotoSlot, StripLayout, ThemeId } from './types';
import { stickerUrl } from './stickers';

export const STYLE_META: Record<ThemeId, { label: string; ink: string; muted: string; photoRadius: number }> = {
  seoul: { label: 'Seoul Clean', ink: '#1F2335', muted: '#6B7085', photoRadius: 0 },
  y2k: { label: 'Y2K Chrome', ink: '#1B1F3B', muted: '#2E3450', photoRadius: 10 },
  film: { label: 'Film 35mm', ink: '#F5F5F5', muted: '#FF8A1F', photoRadius: 0 },
  scrapbook: { label: 'Scrapbook', ink: '#3B2F2F', muted: '#6B5444', photoRadius: 2 },
  pastel: { label: 'Pastel Cloud', ink: '#4A3B7A', muted: '#62529A', photoRadius: 22 },
  night: { label: 'Night Flash', ink: '#FFFFFF', muted: '#FF8DE6', photoRadius: 6 },
  editorial: { label: 'Editorial', ink: '#161614', muted: '#3F6212', photoRadius: 0 },
  noir: { label: 'Lime Noir', ink: '#F2EFE6', muted: '#A3E635', photoRadius: 0 },
  contact: { label: 'Contact Sheet', ink: '#F2EFE6', muted: '#A3E635', photoRadius: 0 },
};

export function applyFilter(ctx: CanvasRenderingContext2D, f: FilterId, w: number, h: number): void {
  if (f === 'normal') return;
  const im = ctx.getImageData(0, 0, w, h);
  const d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;

    if (f === 'bw') {
      d[i] = d[i + 1] = d[i + 2] = Math.min(255, Math.max(0, (y - 128) * 1.1 + 128));
    } else if (f === 'warm') {
      d[i] = Math.min(255, r * 1.1 + 14);
      d[i + 1] = Math.min(255, g * 1.02 + 6);
      d[i + 2] = Math.max(0, b * 0.86);
    } else if (f === 'cool') {
      d[i] = Math.max(0, r * 0.9);
      d[i + 1] = Math.min(255, g * 1.02 + 4);
      d[i + 2] = Math.min(255, b * 1.14 + 12);
    } else if (f === 'film') {
      // Lifted analog blacks + subtle organic film grain
      const pxIdx = i / 4;
      const grain = (((pxIdx * 1103515245 + 12345) >> 16) & 15) - 7;
      d[i] = Math.min(255, Math.max(0, r * 0.9 + 26 + grain));
      d[i + 1] = Math.min(255, Math.max(0, g * 0.92 + 22 + grain));
      d[i + 2] = Math.min(255, Math.max(0, b * 0.86 + 24 + grain));
    } else {
      // flash: direct-flash look, bright and punchy with a cool lift
      const c = 1.15;
      d[i] = Math.min(255, Math.max(0, (r - 128) * c + 128 + 18));
      d[i + 1] = Math.min(255, Math.max(0, (g - 128) * c + 128 + 18));
      d[i + 2] = Math.min(255, Math.max(0, (b - 128) * c + 128 + 26));
    }
  }
  ctx.putImageData(im, 0, 0);

  if (f === 'film') {
    ctx.save();
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(15, 12, 8, 0.28)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
}

function loadSlotImage(slot: PhotoSlot): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(slot.blob);
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('render'));
    };
    img.src = url;
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const sw = img.naturalWidth || img.width || dw;
  const sh = img.naturalHeight || img.height || dh;
  const targetRatio = dw / dh;
  const sourceRatio = sw / sh;

  let sx = 0;
  let sy = 0;
  let cropW = sw;
  let cropH = sh;

  if (sourceRatio > targetRatio) {
    cropW = sh * targetRatio;
    sx = (sw - cropW) / 2;
  } else if (sourceRatio < targetRatio) {
    cropH = sw / targetRatio;
    sy = (sh - cropH) / 2;
  }

  ctx.drawImage(img, sx, sy, cropW, cropH, dx, dy, dw, dh);
}

async function renderFilteredFrame(slot: PhotoSlot, w: number, h: number, filter: FilterId): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');
  const img = await loadSlotImage(slot);
  drawCoverImage(ctx, img, 0, 0, w, h);
  applyFilter(ctx, filter, w, h);
  return c;
}

// Deterministic pseudo-random so the same session always renders the same paper texture/edges.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

function fourPointStar(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx + r * 0.12, cy - r * 0.12, cx + r, cy);
  ctx.quadraticCurveTo(cx + r * 0.12, cy + r * 0.12, cx, cy + r);
  ctx.quadraticCurveTo(cx - r * 0.12, cy + r * 0.12, cx - r, cy);
  ctx.quadraticCurveTo(cx - r * 0.12, cy - r * 0.12, cx, cy - r);
  ctx.closePath();
}

export function drawBackground(ctx: CanvasRenderingContext2D, t: ThemeId, w: number, h: number): void {
  ctx.save();
  if (t === 'y2k') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#F4F6FA');
    g.addColorStop(0.35, '#C9D1E0');
    g.addColorStop(0.5, '#F9FAFD');
    g.addColorStop(0.75, '#AEB8CC');
    g.addColorStop(1, '#EEF1F7');
    ctx.fillStyle = g;
  } else if (t === 'pastel') {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#FFE1EC');
    g.addColorStop(1, '#E6E4FF');
    ctx.fillStyle = g;
  } else {
    ctx.fillStyle = { seoul: '#FFFFFF', film: '#121212', scrapbook: '#E7D3B8', night: '#0B0B12', editorial: '#ECE7DC', noir: '#141412', contact: '#111111' }[t];
  }
  ctx.fillRect(0, 0, w, h);

  if (t === 'scrapbook' || t === 'editorial') {
    const rnd = seeded(7);
    ctx.fillStyle = t === 'scrapbook' ? 'rgba(90, 60, 30, 0.12)' : 'rgba(22, 22, 20, 0.07)';
    for (let i = 0; i < (w * h) / 3000; i++) {
      ctx.beginPath();
      ctx.arc(rnd() * w, rnd() * h, 0.6 + rnd() * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (t === 'night') {
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, Math.max(w, h) * 0.8);
    g.addColorStop(0, 'rgba(255, 79, 216, 0.22)');
    g.addColorStop(1, 'rgba(255, 79, 216, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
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

export function drawTheme(ctx: CanvasRenderingContext2D, t: ThemeId, w: number, h: number): void {
  ctx.save();
  if (t === 'seoul') {
    ctx.strokeStyle = '#1F2335';
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 14, w - 28, h - 28);
    ctx.fillStyle = 'rgba(31, 35, 53, 0.55)';
    ctx.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('OUR.SHOOTS', w - 26, h - 24);
  } else if (t === 'y2k') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.5, '#8E99B0');
    g.addColorStop(1, '#FFFFFF');
    ctx.strokeStyle = g;
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, w - 24, h - 24);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#8E99B0';
    ctx.lineWidth = 2;
    for (const [x, y, r] of [
      [26, 26, 26],
      [w - 26, 26, 20],
      [26, h - 26, 20],
      [w - 26, h - 26, 26],
      [w - 70, 40, 10],
      [60, h - 70, 10],
    ]) {
      fourPointStar(ctx, x, y, r);
      ctx.fill();
      ctx.stroke();
    }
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
  } else if (t === 'pastel') {
    ctx.fillStyle = '#FFFFFF';
    const r = 14;
    const step = r * 2;
    for (let x = 0; x <= w; x += step) {
      ctx.beginPath();
      ctx.arc(x, 0, r, 0, Math.PI * 2);
      ctx.arc(x, h, r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let y = 0; y <= h; y += step) {
      ctx.beginPath();
      ctx.arc(0, y, r, 0, Math.PI * 2);
      ctx.arc(w, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([2, 8]);
    ctx.lineCap = 'round';
    ctx.strokeRect(24, 24, w - 48, h - 48);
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
  } else {
    ctx.strokeStyle = '#FF4FD8';
    ctx.lineWidth = 4;
    ctx.shadowColor = '#FF4FD8';
    ctx.shadowBlur = 18;
    ctx.strokeRect(16, 16, w - 32, h - 32);
    ctx.strokeRect(16, 16, w - 32, h - 32);
  }
  ctx.restore();
}

const CAPTION_FONTS: Record<CaptionFontStyle, { family: string; weight: number; size: number }> = {
  hand: { family: 'Caveat, cursive', weight: 700, size: 34 },
  bold: { family: '"Plus Jakarta Sans", sans-serif', weight: 800, size: 26 },
  type: { family: '"Courier New", monospace', weight: 700, size: 24 },
};

// Canvas does not wait for web fonts; load the caption font first, fall back silently.
async function loadCaptionFont(style: CaptionFontStyle): Promise<void> {
  const f = CAPTION_FONTS[style];
  try {
    await Promise.all([document.fonts?.load?.(`${f.weight} ${f.size}px ${f.family}`), document.fonts?.load?.('400 22px Anton')]);
  } catch {
    // fallback font is fine
  }
}

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  e: EditState,
  r: { x: number; y: number; width: number; height: number },
  theme: ThemeId = 'seoul',
): void {
  const cleanText = e.text.trim();
  const hasDate = e.includeDate && e.dateText.trim().length > 0;
  if (!cleanText && !hasDate) return;

  const meta = STYLE_META[theme];
  const f = CAPTION_FONTS[e.fontStyle] ?? CAPTION_FONTS.bold;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const centerX = r.x + r.width / 2;
  const maxTextWidth = Math.max(120, r.width - 48);
  const mid = r.y + r.height / 2;

  if (cleanText) {
    ctx.fillStyle = meta.ink;
    ctx.font = `${f.weight} ${f.size}px ${f.family}`;
    ctx.fillText(cleanText, centerX, hasDate ? mid - 14 : mid, maxTextWidth);
  }
  if (hasDate) {
    ctx.fillStyle = meta.muted;
    ctx.font = `600 ${cleanText ? 17 : 20}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText(e.dateText, centerX, cleanText ? mid + 18 : mid, maxTextWidth);
  }
  ctx.restore();
}

function drawRoundedFrame(
  ctx: CanvasRenderingContext2D,
  frame: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(frame, x, y);
  ctx.restore();
}

function loadStickerImages(e: EditState): Promise<(HTMLImageElement | null)[]> {
  return Promise.all(
    e.stickers.map(
      (stk) =>
        new Promise<HTMLImageElement | null>((resolve) => {
          const img = new Image();
          img.onload = () => resolve(img);
          img.onerror = () => resolve(null); // a broken sticker is skipped, never fails the whole photo
          img.src = stk.stickerId === 'drawing' ? (stk.src ?? '') : stickerUrl(stk.stickerId, stk.color);
        }),
    ),
  );
}

export function drawStickers(
  ctx: CanvasRenderingContext2D,
  e: EditState,
  totalW: number,
  totalH: number,
  images: (HTMLImageElement | null)[],
): void {
  const baseSize = Math.min(totalW, totalH) * 0.14;
  e.stickers.forEach((stk, i) => {
    const img = images[i];
    if (!img) return;
    const size = baseSize * stk.scale;
    ctx.save();
    ctx.translate(stk.x * totalW, stk.y * totalH);
    ctx.rotate((stk.rotation * Math.PI) / 180);
    ctx.drawImage(img, -size / 2, -size / 2, size, size);
    ctx.restore();
  });
}

async function renderPlacedStickers(ctx: CanvasRenderingContext2D, e: EditState, totalW: number, totalH: number) {
  if (!e.stickers || e.stickers.length === 0) return;
  drawStickers(ctx, e, totalW, totalH, await loadStickerImages(e));
}

export async function renderPhoto(
  slot: PhotoSlot,
  e: EditState,
  theme: ThemeId,
  options?: { includeStickers?: boolean },
): Promise<HTMLCanvasElement> {
  const photoW = 720;
  const photoH = 540;
  const pad = 40;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 96 : 48;

  const totalW = photoW + pad * 2;
  const totalH = pad + photoH + footerH;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const radius = STYLE_META[theme].photoRadius;
  drawBackground(ctx, theme, totalW, totalH);
  await loadCaptionFont(e.fontStyle);

  const frame = await renderFilteredFrame(slot, photoW, photoH, e.filter);
  drawRoundedFrame(ctx, frame, pad, pad, photoW, photoH, radius);

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: pad + photoH + 6, width: photoW, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    await renderPlacedStickers(ctx, e, totalW, totalH);
  }
  return c;
}

const STRIP_PHOTO_W = 640;
const STRIP_PHOTO_H = 480;

export function stripGeometry(
  count: number,
  layout: StripLayout,
  pad: number,
  gap: number,
  footerH: number,
): { totalW: number; totalH: number; cells: Array<{ x: number; y: number }> } {
  const cols = layout === 'grid' ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const cells = Array.from({ length: count }, (_, i) => ({
    x: pad + (i % cols) * (STRIP_PHOTO_W + gap),
    y: pad + Math.floor(i / cols) * (STRIP_PHOTO_H + gap),
  }));
  return {
    totalW: pad * 2 + cols * STRIP_PHOTO_W + (cols - 1) * gap,
    totalH: pad + rows * STRIP_PHOTO_H + Math.max(0, rows - 1) * gap + footerH,
    cells,
  };
}

export async function renderStrip(
  slots: PhotoSlot[],
  e: EditState,
  theme: ThemeId,
  options?: { includeStickers?: boolean; layout?: StripLayout },
): Promise<HTMLCanvasElement> {
  const photoW = STRIP_PHOTO_W;
  const photoH = STRIP_PHOTO_H;
  const pad = 40;
  const gap = 24;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 108 : 54;

  const { totalW, totalH, cells } = stripGeometry(slots.length, options?.layout ?? 'strip', pad, gap, footerH);

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const radius = STYLE_META[theme].photoRadius;
  drawBackground(ctx, theme, totalW, totalH);
  await loadCaptionFont(e.fontStyle);

  for (let i = 0; i < slots.length; i++) {
    const { x, y } = cells[i];
    const frame = await renderFilteredFrame(slots[i], photoW, photoH, e.filter);
    drawRoundedFrame(ctx, frame, x, y, photoW, photoH, radius);
  }

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - footerH + 4, width: totalW - pad * 2, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    await renderPlacedStickers(ctx, e, totalW, totalH);
  }
  return c;
}

export async function renderLdrStrip(
  mine: PhotoSlot[],
  theirs: PhotoSlot[],
  e: EditState,
  theme: ThemeId,
  options?: { includeStickers?: boolean },
): Promise<HTMLCanvasElement> {
  const photoW = 540;
  const photoH = 405;
  const pad = 40;
  const colGap = 20;
  const rowGap = 22;
  const count = Math.min(mine.length, theirs.length);
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 108 : 54;

  const contentW = photoW * 2 + colGap;
  const totalW = contentW + pad * 2;
  const totalH = pad + count * photoH + Math.max(0, count - 1) * rowGap + footerH;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const radius = STYLE_META[theme].photoRadius;
  drawBackground(ctx, theme, totalW, totalH);
  await loadCaptionFont(e.fontStyle);

  for (let i = 0; i < count; i++) {
    const y = pad + i * (photoH + rowGap);
    const [leftFrame, rightFrame] = await Promise.all([
      renderFilteredFrame(mine[i], photoW, photoH, e.filter),
      renderFilteredFrame(theirs[i], photoW, photoH, e.filter),
    ]);
    drawRoundedFrame(ctx, leftFrame, pad, y, photoW, photoH, radius);
    drawRoundedFrame(
      ctx,
      rightFrame,
      pad + photoW + colGap,
      y,
      photoW,
      photoH,
      radius,
    );
  }

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - footerH + 4, width: contentW, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    await renderPlacedStickers(ctx, e, totalW, totalH);
  }
  return c;
}

export async function canvasToBlob(c: HTMLCanvasElement, f: OutputFormat): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) =>
    c.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('export'))),
      f === 'png' ? 'image/png' : 'image/jpeg',
      0.92,
    ),
  );
}
