import type {
  BorderStyle,
  BorderWidth,
  CaptionFontStyle,
  EditState,
  FilterId,
  FramePattern,
  OutputFormat,
  PhotoSlot,
  StripLayout,
  ThemeId,
} from './types';
import { drawFrameOverlay } from './frameOverlays';
import { drawSticker } from './stickers';

type ThemePalette = {
  bg: string;
  secondaryAccent: string;
  ink: string;
  mutedInk: string;
  patternColor: string;
};

const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  classic: {
    bg: '#FFFFFF',
    secondaryAccent: '#F5B642',
    ink: '#17202A',
    mutedInk: '#5B6573',
    patternColor: 'rgba(23, 32, 42, 0.08)',
  },
  colorful: {
    bg: '#FFF5F8',
    secondaryAccent: '#6D28D9',
    ink: '#17202A',
    mutedInk: '#6D28D9',
    patternColor: 'rgba(239, 71, 111, 0.14)',
  },
  minimal: {
    bg: '#FFFFFF',
    secondaryAccent: '#17202A',
    ink: '#17202A',
    mutedInk: '#5B6573',
    patternColor: 'rgba(23, 32, 42, 0.06)',
  },
  festival: {
    bg: '#FFFBF2',
    secondaryAccent: '#E63946',
    ink: '#17202A',
    mutedInk: '#9A3412',
    patternColor: 'rgba(251, 133, 0, 0.15)',
  },
  pastel: {
    bg: '#FAF5FF',
    secondaryAccent: '#EC4899',
    ink: '#3B0764',
    mutedInk: '#7E22CE',
    patternColor: 'rgba(167, 139, 250, 0.18)',
  },
  neon: {
    bg: '#0F172A',
    secondaryAccent: '#EC4899',
    ink: '#F8FAFC',
    mutedInk: '#38BDF8',
    patternColor: 'rgba(34, 211, 238, 0.16)',
  },
};

const BORDER_WIDTH_PX: Record<BorderWidth, number> = {
  thin: 6,
  medium: 12,
  thick: 22,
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
      d[i] = d[i + 1] = d[i + 2] = y;
    } else if (f === 'sepia') {
      d[i] = Math.min(255, y * 1.12 + 22);
      d[i + 1] = Math.min(255, y * 0.92 + 6);
      d[i + 2] = Math.min(255, y * 0.7);
    } else if (f === 'bright') {
      d[i] = Math.min(255, r * 1.16 + 10);
      d[i + 1] = Math.min(255, g * 1.16 + 10);
      d[i + 2] = Math.min(255, b * 1.16 + 10);
    } else if (f === 'warm') {
      d[i] = Math.min(255, r * 1.12 + 12);
      d[i + 1] = Math.min(255, g * 1.03 + 4);
      d[i + 2] = Math.max(0, b * 0.88);
    } else if (f === 'cool') {
      d[i] = Math.max(0, r * 0.9);
      d[i + 1] = Math.min(255, g * 1.02 + 4);
      d[i + 2] = Math.min(255, b * 1.14 + 12);
    } else if (f === 'dramatic') {
      const c = 1.28;
      d[i] = Math.min(255, Math.max(0, (r - 128) * c + 128));
      d[i + 1] = Math.min(255, Math.max(0, (g - 128) * c + 128));
      d[i + 2] = Math.min(255, Math.max(0, (b - 128) * c + 128));
    } else if (f === 'dreamy') {
      // Soft pastel glow & lifted highlights
      d[i] = Math.min(255, r * 0.92 + 34);
      d[i + 1] = Math.min(255, g * 0.9 + 30);
      d[i + 2] = Math.min(255, b * 0.96 + 38);
    } else if (f === 'film') {
      // Lifted analog blacks + subtle organic film grain
      const pxIdx = i / 4;
      const grain = (((pxIdx * 1103515245 + 12345) >> 16) & 15) - 7;
      d[i] = Math.min(255, Math.max(0, r * 0.9 + 26 + grain));
      d[i + 1] = Math.min(255, Math.max(0, g * 0.92 + 22 + grain));
      d[i + 2] = Math.min(255, Math.max(0, b * 0.86 + 24 + grain));
    } else if (f === 'golden') {
      // Warm sun-kissed amber/peach highlights
      d[i] = Math.min(255, r * 1.18 + 18);
      d[i + 1] = Math.min(255, g * 1.06 + 8);
      d[i + 2] = Math.max(0, b * 0.78);
    } else if (f === 'cyber') {
      // Neon duotone: deep violet shadows, electric cyan/magenta highlights
      const t = y / 255;
      d[i] = Math.min(255, Math.round(30 + t * 215 * 0.95));
      d[i + 1] = Math.min(255, Math.round(20 + t * 185 + (1 - t) * 20));
      d[i + 2] = Math.min(255, Math.round(95 + t * 160));
    } else {
      // vintage
      d[i] = Math.min(255, r * 1.08 + 14);
      d[i + 1] = Math.min(255, g * 0.96 + 10);
      d[i + 2] = Math.min(255, b * 0.8 + 14);
    }
  }
  ctx.putImageData(im, 0, 0);

  if (f === 'golden') {
    ctx.save();
    const glow = ctx.createRadialGradient(w * 0.85, h * 0.15, 10, w * 0.85, h * 0.15, Math.max(w, h) * 0.8);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.28)');
    glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  } else if (f === 'film') {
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

function drawPattern(ctx: CanvasRenderingContext2D, pattern: FramePattern, color: string, w: number, h: number): void {
  if (pattern === 'plain') return;
  ctx.save();
  if (pattern === 'dots') {
    ctx.fillStyle = color;
    for (let y = 20; y < h; y += 36) {
      for (let x = 20; x < w; x += 36) {
        ctx.beginPath();
        ctx.arc(x + ((y / 36) % 2 === 0 ? 0 : 18), y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'stripes') {
    ctx.strokeStyle = color;
    ctx.lineWidth = 6;
    for (let x = -h; x < w + h; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h, h);
      ctx.stroke();
    }
  } else if (pattern === 'confetti') {
    const confettiColors = ['#EF476F', '#FFD166', '#06D6A0', '#118AB2', '#A78BFA'];
    let idx = 0;
    for (let y = 18; y < h; y += 44) {
      for (let x = 18; x < w; x += 48) {
        ctx.save();
        ctx.translate(x + (idx % 3) * 7, y + (idx % 2) * 9);
        ctx.rotate(((idx * 37) % 180) * (Math.PI / 180));
        ctx.fillStyle = confettiColors[idx % confettiColors.length];
        ctx.globalAlpha = 0.35;
        ctx.fillRect(-6, -3, 12, 6);
        ctx.restore();
        idx++;
      }
    }
  } else if (pattern === 'hearts') {
    let idx = 0;
    for (let y = 24; y < h; y += 52) {
      for (let x = 24; x < w; x += 56) {
        ctx.save();
        ctx.translate(x + ((y / 52) % 2 === 0 ? 0 : 24), y);
        ctx.rotate(((idx % 3) - 1) * 0.25);
        ctx.fillStyle = idx % 2 === 0 ? '#FB7185' : color;
        ctx.globalAlpha = 0.26;
        const r = 7;
        ctx.beginPath();
        ctx.moveTo(0, r * 0.8);
        ctx.bezierCurveTo(-r, r * 0.1, -r, -r * 0.8, -r * 0.4, -r * 0.8);
        ctx.bezierCurveTo(-r * 0.1, -r * 0.8, 0, -r * 0.45, 0, -r * 0.35);
        ctx.bezierCurveTo(0, -r * 0.45, r * 0.1, -r * 0.8, r * 0.4, -r * 0.8);
        ctx.bezierCurveTo(r, -r * 0.8, r, r * 0.1, 0, r * 0.8);
        ctx.fill();
        ctx.restore();
        idx++;
      }
    }
  } else if (pattern === 'stars') {
    let idx = 0;
    for (let y = 22; y < h; y += 48) {
      for (let x = 22; x < w; x += 48) {
        ctx.save();
        ctx.translate(x + ((y / 48) % 2 === 0 ? 0 : 22), y);
        ctx.fillStyle = idx % 2 === 0 ? '#F59E0B' : color;
        ctx.globalAlpha = 0.28;
        const r = idx % 3 === 0 ? 8 : 5;
        ctx.beginPath();
        ctx.moveTo(0, -r);
        ctx.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
        ctx.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
        ctx.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
        ctx.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
        ctx.fill();
        ctx.restore();
        idx++;
      }
    }
  } else if (pattern === 'checker') {
    const size = 28;
    ctx.fillStyle = color;
    for (let y = 0; y < h; y += size) {
      for (let x = 0; x < w; x += size) {
        if ((Math.floor(x / size) + Math.floor(y / size)) % 2 === 0) {
          ctx.fillRect(x, y, size, size);
        }
      }
    }
  }
  ctx.restore();
}

export function drawTheme(
  ctx: CanvasRenderingContext2D,
  t: ThemeId,
  w: number,
  h: number,
  options?: {
    borderStyle?: BorderStyle;
    borderColor?: string;
    borderWidth?: BorderWidth;
  },
): void {
  const p = THEME_PALETTES[t];
  const style = options?.borderStyle ?? 'double';
  const strokeColor = options?.borderColor ?? '#17202A';
  const lineW = BORDER_WIDTH_PX[options?.borderWidth ?? 'medium'];

  if (style === 'none') return;

  ctx.save();
  if (style === 'solid' || style === 'polaroid') {
    ctx.lineWidth = lineW;
    ctx.strokeStyle = strokeColor;
    ctx.strokeRect(lineW / 2, lineW / 2, w - lineW, h - lineW);
  } else if (style === 'dashed') {
    ctx.lineWidth = Math.max(4, lineW * 0.7);
    ctx.strokeStyle = strokeColor;
    ctx.setLineDash([18, 12]);
    ctx.strokeRect(lineW / 2 + 4, lineW / 2 + 4, w - lineW - 8, h - lineW - 8);
    ctx.setLineDash([]);
  } else {
    // double
    ctx.lineWidth = lineW;
    ctx.strokeStyle = strokeColor;
    ctx.strokeRect(lineW / 2, lineW / 2, w - lineW, h - lineW);

    const innerOffset = lineW + 10;
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.secondaryAccent;
    ctx.strokeRect(innerOffset, innerOffset, w - innerOffset * 2, h - innerOffset * 2);
  }
  ctx.restore();
}

const CAPTION_FONT_FAMILIES: Record<CaptionFontStyle, string> = {
  modern: 'system-ui, -apple-system, sans-serif',
  serif: 'Georgia, "Times New Roman", serif',
  mono: 'ui-monospace, SFMono-Regular, Menlo, monospace',
};

export function drawOverlay(
  ctx: CanvasRenderingContext2D,
  e: EditState,
  r: { x: number; y: number; width: number; height: number },
  theme: ThemeId = 'classic',
): void {
  const cleanText = e.text.trim();
  const hasDate = e.includeDate && e.dateText.trim().length > 0;
  if (!cleanText && !hasDate) return;

  const p = THEME_PALETTES[theme];
  const mainColor = e.textColor || p.ink;
  const fontFamily = CAPTION_FONT_FAMILIES[e.fontStyle ?? 'modern'];
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const centerX = r.x + r.width / 2;
  const maxTextWidth = Math.max(120, r.width - 48);

  if (cleanText && hasDate) {
    ctx.fillStyle = mainColor;
    ctx.font = `700 26px ${fontFamily}`;
    ctx.fillText(cleanText, centerX, r.y + r.height / 2 - 14, maxTextWidth);

    ctx.fillStyle = p.mutedInk;
    ctx.font = `600 18px ${fontFamily}`;
    ctx.fillText(e.dateText, centerX, r.y + r.height / 2 + 18, maxTextWidth);
  } else if (cleanText) {
    ctx.fillStyle = mainColor;
    ctx.font = `700 28px ${fontFamily}`;
    ctx.fillText(cleanText, centerX, r.y + r.height / 2, maxTextWidth);
  } else if (hasDate) {
    ctx.fillStyle = p.mutedInk;
    ctx.font = `600 20px ${fontFamily}`;
    ctx.fillText(e.dateText, centerX, r.y + r.height / 2, maxTextWidth);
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
  rounded: boolean,
  borderColor: string,
) {
  ctx.save();
  const radius = rounded ? 18 : 0;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.clip();
  ctx.drawImage(frame, x, y);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function renderPlacedStickers(ctx: CanvasRenderingContext2D, e: EditState, totalW: number, totalH: number) {
  if (!e.stickers || e.stickers.length === 0) return;
  const baseSize = Math.min(totalW, totalH) * 0.14;
  e.stickers.forEach((stk) => {
    drawSticker(ctx, stk.stickerId, stk.x * totalW, stk.y * totalH, baseSize, stk.scale, stk.rotation);
  });
}

export async function renderPhoto(
  slot: PhotoSlot,
  e: EditState,
  theme: ThemeId,
  options?: { includeStickers?: boolean },
): Promise<HTMLCanvasElement> {
  const photoW = 720;
  const photoH = 540;
  const pad = e.borderWidth === 'thick' ? 46 : e.borderWidth === 'thin' ? 28 : 36;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const extraPolaroid = e.borderStyle === 'polaroid' ? 42 : 0;
  const footerH = (hasCaption ? 96 : 48) + extraPolaroid;

  const totalW = photoW + pad * 2;
  const totalH = pad + photoH + footerH;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const palette = THEME_PALETTES[theme];
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, totalW, totalH);

  drawPattern(ctx, e.pattern, palette.patternColor, totalW, totalH);

  const frame = await renderFilteredFrame(slot, photoW, photoH, e.filter);
  drawRoundedFrame(ctx, frame, pad, pad, photoW, photoH, e.roundedCorners, palette.secondaryAccent);
  drawFrameOverlay(ctx, e.frameOverlay ?? 'none', pad, pad, photoW, photoH, {
    slotIndex: 0,
    roundedCorners: e.roundedCorners,
    accentColor: palette.secondaryAccent,
  });

  drawTheme(ctx, theme, totalW, totalH, {
    borderStyle: e.borderStyle,
    borderColor: e.borderColor,
    borderWidth: e.borderWidth,
  });

  drawOverlay(
    ctx,
    e,
    { x: pad, y: pad + photoH + 6, width: photoW, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    renderPlacedStickers(ctx, e, totalW, totalH);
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
  const pad = e.borderWidth === 'thick' ? 48 : e.borderWidth === 'thin' ? 32 : 40;
  const gap = 24;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const extraPolaroid = e.borderStyle === 'polaroid' ? 36 : 0;
  const footerH = (hasCaption ? 108 : 54) + extraPolaroid;

  const { totalW, totalH, cells } = stripGeometry(slots.length, options?.layout ?? 'strip', pad, gap, footerH);

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const palette = THEME_PALETTES[theme];
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, totalW, totalH);

  drawPattern(ctx, e.pattern, palette.patternColor, totalW, totalH);

  for (let i = 0; i < slots.length; i++) {
    const { x, y } = cells[i];
    const frame = await renderFilteredFrame(slots[i], photoW, photoH, e.filter);
    drawRoundedFrame(ctx, frame, x, y, photoW, photoH, e.roundedCorners, palette.secondaryAccent);
    drawFrameOverlay(ctx, e.frameOverlay ?? 'none', x, y, photoW, photoH, {
      slotIndex: i,
      roundedCorners: e.roundedCorners,
      accentColor: palette.secondaryAccent,
    });
  }

  drawTheme(ctx, theme, totalW, totalH, {
    borderStyle: e.borderStyle,
    borderColor: e.borderColor,
    borderWidth: e.borderWidth,
  });

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - footerH + 4, width: totalW - pad * 2, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    renderPlacedStickers(ctx, e, totalW, totalH);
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
  const pad = e.borderWidth === 'thick' ? 48 : e.borderWidth === 'thin' ? 32 : 40;
  const colGap = 20;
  const rowGap = 22;
  const count = Math.min(mine.length, theirs.length);
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const extraPolaroid = e.borderStyle === 'polaroid' ? 36 : 0;
  const footerH = (hasCaption ? 108 : 54) + extraPolaroid;

  const contentW = photoW * 2 + colGap;
  const totalW = contentW + pad * 2;
  const totalH = pad + count * photoH + Math.max(0, count - 1) * rowGap + footerH;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const palette = THEME_PALETTES[theme];
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, totalW, totalH);

  drawPattern(ctx, e.pattern, palette.patternColor, totalW, totalH);

  for (let i = 0; i < count; i++) {
    const y = pad + i * (photoH + rowGap);
    const [leftFrame, rightFrame] = await Promise.all([
      renderFilteredFrame(mine[i], photoW, photoH, e.filter),
      renderFilteredFrame(theirs[i], photoW, photoH, e.filter),
    ]);
    drawRoundedFrame(ctx, leftFrame, pad, y, photoW, photoH, e.roundedCorners, palette.secondaryAccent);
    drawFrameOverlay(ctx, e.frameOverlay ?? 'none', pad, y, photoW, photoH, {
      slotIndex: i,
      roundedCorners: e.roundedCorners,
      accentColor: palette.secondaryAccent,
    });
    drawRoundedFrame(
      ctx,
      rightFrame,
      pad + photoW + colGap,
      y,
      photoW,
      photoH,
      e.roundedCorners,
      palette.secondaryAccent,
    );
    drawFrameOverlay(ctx, e.frameOverlay ?? 'none', pad + photoW + colGap, y, photoW, photoH, {
      slotIndex: i,
      roundedCorners: e.roundedCorners,
      accentColor: palette.secondaryAccent,
    });
  }

  drawTheme(ctx, theme, totalW, totalH, {
    borderStyle: e.borderStyle,
    borderColor: e.borderColor,
    borderWidth: e.borderWidth,
  });

  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - footerH + 4, width: contentW, height: footerH - 22 },
    theme,
  );

  if (options?.includeStickers !== false) {
    renderPlacedStickers(ctx, e, totalW, totalH);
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
