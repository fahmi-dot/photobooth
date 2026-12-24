import type { CaptionFontStyle, EditState, FilterId, OutputFormat, PhotoSlot, StripLayout, ThemeId } from './types';
import { stickerUrl } from './stickers';
import { footerExtra, getStyle, loadStyleArt } from './styles';
import { drawShapedPhoto } from './photoShapes';
import { clampPan, coverRect, DEFAULT_FRAME_POS, type FramePos, type Hole } from './frames';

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

/** A sewn seam down x = sx: separate slanted stitches of red thread across the join, with needle holes. */
export function drawStitches(ctx: CanvasRenderingContext2D, sx: number, y: number, h: number): void {
  const step = 34;
  const reach = 17;
  const slant = 12;
  const n = Math.max(2, Math.floor((h - 20) / step));
  const y0 = y + (h - (n - 1) * step) / 2;
  ctx.save();
  // the join itself: a faint fold where the two pieces meet
  ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
  ctx.fillRect(sx - 1, y, 2, h);
  ctx.lineCap = 'round';
  const stitch = (color: string, width: number, dx: number, dy: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    for (let k = 0; k < n; k++) {
      const cy = y0 + k * step;
      ctx.beginPath();
      ctx.moveTo(sx - reach + dx, cy - slant / 2 + dy);
      ctx.lineTo(sx + reach + dx, cy + slant / 2 + dy);
      ctx.stroke();
    }
  };
  ctx.fillStyle = 'rgba(25, 10, 5, 0.6)';
  for (let k = 0; k < n; k++) {
    const cy = y0 + k * step;
    for (const [px, py] of [[sx - reach, cy - slant / 2], [sx + reach, cy + slant / 2]]) {
      ctx.beginPath();
      ctx.arc(px, py, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  stitch('rgba(0, 0, 0, 0.35)', 7, 1.5, 2.5);
  stitch('#B4232A', 6, 0, 0);
  stitch('rgba(255, 200, 200, 0.7)', 1.6, -0.6, -1.4);
  ctx.restore();
}

/** Strips of translucent tape across the join, with jagged torn ends. */
export function drawTape(ctx: CanvasRenderingContext2D, sx: number, y: number, h: number): void {
  const len = 130;
  const wide = 40;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
  ctx.fillRect(sx - 1, y, 2, h);
  for (const [f, tilt] of [[0.2, -8], [0.68, 6]] as const) {
    ctx.save();
    ctx.translate(sx, y + h * f);
    ctx.rotate((tilt * Math.PI) / 180);
    ctx.beginPath();
    ctx.moveTo(-len / 2, -wide / 2);
    ctx.lineTo(len / 2, -wide / 2);
    for (let k = 0; k <= 6; k++) ctx.lineTo(len / 2 + (k % 2 ? -4 : 0), -wide / 2 + (wide * k) / 6);
    ctx.lineTo(-len / 2, wide / 2);
    for (let k = 6; k >= 0; k--) ctx.lineTo(-len / 2 + (k % 2 ? 4 : 0), -wide / 2 + (wide * k) / 6);
    ctx.closePath();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.25)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = 'rgba(240, 230, 200, 0.78)';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.fillRect(-len / 2 + 6, -wide / 2 + 4, len - 12, wide * 0.22);
    ctx.restore();
  }
  ctx.restore();
}

const SEAMS = { stitch: drawStitches, tape: drawTape };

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

export function drawBackground(ctx: CanvasRenderingContext2D, t: ThemeId, w: number, h: number): void {
  ctx.save();
  getStyle(t).background(ctx, w, h);
  ctx.restore();
}

export function drawTheme(ctx: CanvasRenderingContext2D, t: ThemeId, w: number, h: number): void {
  ctx.save();
  getStyle(t).decorate(ctx, w, h);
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

  const meta = getStyle(theme);
  const f = CAPTION_FONTS[e.fontStyle] ?? CAPTION_FONTS.bold;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const centerX = r.x + r.width / 2;
  const maxTextWidth = Math.max(120, r.width - 48);
  const mid = r.y + r.height / 2;

  const halo = (text: string, y: number, width: number) => {
    if (!meta.captionHalo) return;
    ctx.lineJoin = 'round';
    ctx.lineWidth = width;
    ctx.strokeStyle = meta.captionHalo;
    ctx.strokeText(text, centerX, y, maxTextWidth);
  };
  if (cleanText) {
    const y = hasDate ? mid - 14 : mid;
    ctx.font = `${f.weight} ${f.size}px ${f.family}`;
    halo(cleanText, y, 8);
    ctx.fillStyle = meta.ink;
    ctx.fillText(cleanText, centerX, y, maxTextWidth);
  }
  if (hasDate) {
    const y = cleanText ? mid + 18 : mid;
    ctx.font = `600 ${cleanText ? 17 : 20}px "Plus Jakarta Sans", sans-serif`;
    halo(e.dateText, y, 6);
    ctx.fillStyle = meta.muted;
    ctx.fillText(e.dateText, centerX, y, maxTextWidth);
  }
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

/** Frames that already print OUR.SHOOTS in their own design. */
const BRANDED = new Set(['seoul', 'film', 'editorial', 'noir', 'contact']);

/** Luminance mean and spread of a box; null without pixel access (test canvas). */
function boxTone(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  try {
    const d = ctx.getImageData(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))).data;
    let sum = 0;
    let sq = 0;
    const n = d.length / 4;
    for (let i = 0; i < d.length; i += 4) {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      sum += l;
      sq += l * l;
    }
    const mean = sum / n;
    return { mean, spread: Math.sqrt(Math.max(0, sq / n - mean * mean)) };
  } catch {
    return null;
  }
}

/**
 * Small OUR.SHOOTS in the top margin, in Editorial's Anton. Starts right-aligned with the photos and
 * slides left (up to the middle) until it sits on plain background; no plain spot = no mark, so it
 * never covers the frame's art. Ink or white, whichever reads there.
 */
export async function drawBrandMark(ctx: CanvasRenderingContext2D, theme: ThemeId, w: number, top: number, pad: number) {
  if (BRANDED.has(theme)) return;
  const size = Math.round(Math.max(9, Math.min(12, top * 0.36)));
  const font = `400 ${size}px Anton, "Arial Narrow", sans-serif`;
  await Promise.resolve(globalThis.document?.fonts?.load?.(font)).catch(() => undefined);
  ctx.save();
  ctx.font = font;
  const tw = ctx.measureText?.('OUR.SHOOTS')?.width || size * 5;
  const y = Math.round(top / 2 + size * 0.36);
  const m = 5; // clear space around the letters that must be plain too
  let x = w - pad;
  let tone = boxTone(ctx, x - tw - m, y - size - m, tw + m * 2, size + m * 2);
  while (tone && tone.spread > 14 && x - tw > w / 2) {
    x -= 12;
    tone = boxTone(ctx, x - tw - m, y - size - m, tw + m * 2, size + m * 2);
  }
  if (tone && tone.spread > 14) {
    ctx.restore();
    return;
  }
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = tone && tone.mean < 140 ? '#FFFFFF' : '#161614';
  ctx.globalAlpha = 0.85;
  ctx.fillText('OUR.SHOOTS', x, y);
  ctx.restore();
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
  const st = getStyle(theme);
  const pad = st.pad ?? 40;
  const top = st.top ?? pad;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 96 : 48;

  const totalW = photoW + pad * 2;
  const totalH = top + photoH + footerH + footerExtra(theme, totalW);

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const cell = (frame: HTMLCanvasElement, x: number, y: number, w: number, h: number, i: number) =>
    drawShapedPhoto(ctx, (c) => c.drawImage(frame, x, y), { x, y, w, h }, st.photo, i, st.photoRadius, st.photoBorder);
  await Promise.all([loadCaptionFont(e.fontStyle), loadStyleArt(theme)]);
  drawBackground(ctx, theme, totalW, totalH);

  const frame = await renderFilteredFrame(slot, photoW, photoH, e.filter);
  cell(frame, pad, top, photoW, photoH, 0);

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: top + photoH + 6, width: photoW, height: footerH - 22 },
    theme,
  );

  await drawBrandMark(ctx, theme, totalW, st.top ?? pad, pad);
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
  top = pad,
): { totalW: number; totalH: number; cells: Array<{ x: number; y: number }> } {
  const cols = layout === 'grid' ? 2 : 1;
  const rows = Math.ceil(count / cols);
  const cells = Array.from({ length: count }, (_, i) => ({
    x: pad + (i % cols) * (STRIP_PHOTO_W + gap),
    y: top + Math.floor(i / cols) * (STRIP_PHOTO_H + gap),
  }));
  return {
    totalW: pad * 2 + cols * STRIP_PHOTO_W + (cols - 1) * gap,
    totalH: top + rows * STRIP_PHOTO_H + Math.max(0, rows - 1) * gap + footerH,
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
  const st = getStyle(theme);
  const pad = st.pad ?? 40;
  const gap = st.gap ?? 24;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 108 : 54;

  const geo = stripGeometry(slots.length, options?.layout ?? 'strip', pad, gap, footerH, st.top);
  const { totalW, cells } = geo;
  const extra = footerExtra(theme, totalW);
  const totalH = geo.totalH + extra;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const cell = (frame: HTMLCanvasElement, x: number, y: number, w: number, h: number, i: number) =>
    drawShapedPhoto(ctx, (c) => c.drawImage(frame, x, y), { x, y, w, h }, st.photo, i, st.photoRadius, st.photoBorder);
  await Promise.all([loadCaptionFont(e.fontStyle), loadStyleArt(theme)]);
  drawBackground(ctx, theme, totalW, totalH);

  for (let i = 0; i < slots.length; i++) {
    const { x, y } = cells[i];
    const frame = await renderFilteredFrame(slots[i], photoW, photoH, e.filter);
    cell(frame, x, y, photoW, photoH, i);
  }

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - extra - footerH + 4, width: totalW - pad * 2, height: footerH - 22 },
    theme,
  );

  await drawBrandMark(ctx, theme, totalW, st.top ?? pad, pad);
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
  const st = getStyle(theme);
  const pad = st.pad ?? 40;
  const rowGap = st.gap ?? 22;
  const top = st.top ?? pad;
  const count = Math.min(mine.length, theirs.length);
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 108 : 54;

  // each row is one wide photo: you on the left, your partner on the right, no gap between
  const contentW = photoW * 2;
  const totalW = contentW + pad * 2;
  const ldrExtra = footerExtra(theme, totalW);
  const totalH = top + count * photoH + Math.max(0, count - 1) * rowGap + footerH + ldrExtra;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  await Promise.all([loadCaptionFont(e.fontStyle), loadStyleArt(theme)]);
  drawBackground(ctx, theme, totalW, totalH);

  for (let i = 0; i < count; i++) {
    const y = top + i * (photoH + rowGap);
    const [leftFrame, rightFrame] = await Promise.all([
      renderFilteredFrame(mine[i], photoW, photoH, e.filter),
      renderFilteredFrame(theirs[i], photoW, photoH, e.filter),
    ]);
    drawShapedPhoto(
      ctx,
      (c) => {
        c.drawImage(leftFrame, pad, y);
        c.drawImage(rightFrame, pad + photoW, y);
        // drawn inside the photo's shape and tilt, so the seam follows the photo
        if (e.ldrSeam && e.ldrSeam !== 'cut') SEAMS[e.ldrSeam](c, pad + photoW, y, photoH);
      },
      { x: pad, y, w: contentW, h: photoH },
      st.photo,
      i,
      st.photoRadius,
      st.photoBorder,
    );
  }

  drawTheme(ctx, theme, totalW, totalH);

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - ldrExtra - footerH + 4, width: contentW, height: footerH - 22 },
    theme,
  );

  await drawBrandMark(ctx, theme, totalW, st.top ?? pad, pad);
  if (options?.includeStickers !== false) {
    await renderPlacedStickers(ctx, e, totalW, totalH);
  }
  return c;
}

// Hole-sized canvas: the photo is drawn at its pan/zoom rect, so it is clipped to the hole for free.
async function renderHole(slot: PhotoSlot, hole: Hole, pos: FramePos, filter: FilterId): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = hole.w;
  c.height = hole.h;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');
  const img = await loadSlotImage(slot);
  const pw = img.naturalWidth || slot.width;
  const ph = img.naturalHeight || slot.height;
  const r = coverRect(pw, ph, hole, clampPan(pw, ph, hole, pos));
  ctx.drawImage(img, r.x - hole.x, r.y - hole.y, r.w, r.h);
  applyFilter(ctx, filter, hole.w, hole.h);
  return c;
}

/** Custom PNG frame: photos behind the holes, PNG on top, then stickers. No theme or caption. */
export async function renderFramed(
  slots: PhotoSlot[],
  e: EditState,
  options?: { includeStickers?: boolean },
): Promise<HTMLCanvasElement> {
  const frame = e.frame;
  if (!frame) throw new Error('render');
  const c = document.createElement('canvas');
  c.width = frame.width;
  c.height = frame.height;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const holes = await Promise.all(
    frame.holes.map((hole, i) =>
      slots[i] ? renderHole(slots[i], hole, e.framePos[i] ?? DEFAULT_FRAME_POS, e.filter) : null,
    ),
  );
  holes.forEach((hc, i) => hc && ctx.drawImage(hc, frame.holes[i].x, frame.holes[i].y));

  const png = await createImageBitmap(frame.blob);
  ctx.drawImage(png, 0, 0);
  png.close();

  if (options?.includeStickers !== false) {
    await renderPlacedStickers(ctx, e, frame.width, frame.height);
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
