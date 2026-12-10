import type { EditState, PhotoSlot, FilterId, ThemeId, OutputFormat } from './types';

type ThemePalette = {
  bg: string;
  outerBorder: string;
  innerBorder: string;
  accent: string;
  ink: string;
  mutedInk: string;
};

const THEME_PALETTES: Record<ThemeId, ThemePalette> = {
  classic: {
    bg: '#FFFFFF',
    outerBorder: '#17202A',
    innerBorder: '#F5B642',
    accent: '#F5B642',
    ink: '#17202A',
    mutedInk: '#5B6573',
  },
  colorful: {
    bg: '#FFF7FA',
    outerBorder: '#EF476F',
    innerBorder: '#6D28D9',
    accent: '#06D6A0',
    ink: '#17202A',
    mutedInk: '#6D28D9',
  },
  minimal: {
    bg: '#FFFFFF',
    outerBorder: '#D0D5DD',
    innerBorder: '#17202A',
    accent: '#17202A',
    ink: '#17202A',
    mutedInk: '#5B6573',
  },
  festival: {
    bg: '#FFFBF2',
    outerBorder: '#FB8500',
    innerBorder: '#F59E0B',
    accent: '#E63946',
    ink: '#17202A',
    mutedInk: '#9A3412',
  },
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
    } else {
      // vintage: warm fade with slightly lifted shadows
      d[i] = Math.min(255, r * 1.08 + 14);
      d[i + 1] = Math.min(255, g * 0.96 + 10);
      d[i + 2] = Math.min(255, b * 0.8 + 14);
    }
  }
  ctx.putImageData(im, 0, 0);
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

export function drawTheme(ctx: CanvasRenderingContext2D, t: ThemeId, w: number, h: number): void {
  const p = THEME_PALETTES[t];

  ctx.save();
  if (t === 'minimal') {
    ctx.lineWidth = 4;
    ctx.strokeStyle = p.outerBorder;
    ctx.strokeRect(2, 2, w - 4, h - 4);
    ctx.lineWidth = 2;
    ctx.strokeStyle = p.innerBorder;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  } else if (t === 'classic') {
    ctx.lineWidth = 10;
    ctx.strokeStyle = p.outerBorder;
    ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.innerBorder;
    ctx.strokeRect(18, 18, w - 36, h - 36);
  } else if (t === 'colorful') {
    ctx.lineWidth = 14;
    ctx.strokeStyle = p.outerBorder;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.lineWidth = 4;
    ctx.strokeStyle = p.innerBorder;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Subtle festive dots in the four corners
    const dots = [
      { x: 20, y: 20, color: p.accent },
      { x: w - 20, y: 20, color: '#F59E0B' },
      { x: 20, y: h - 20, color: '#F59E0B' },
      { x: w - 20, y: h - 20, color: p.accent },
    ];
    dots.forEach((dot) => {
      ctx.beginPath();
      ctx.arc(dot.x, dot.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = dot.color;
      ctx.fill();
    });
  } else {
    // festival
    ctx.lineWidth = 14;
    ctx.strokeStyle = p.outerBorder;
    ctx.strokeRect(7, 7, w - 14, h - 14);
    ctx.lineWidth = 3;
    ctx.strokeStyle = p.innerBorder;
    ctx.strokeRect(20, 20, w - 40, h - 40);

    // Warm corner diamond accents
    const corners = [
      [20, 20],
      [w - 20, 20],
      [20, h - 20],
      [w - 20, h - 20],
    ];
    ctx.fillStyle = p.accent;
    corners.forEach(([cx, cy]) => {
      ctx.beginPath();
      ctx.moveTo(cx, cy - 8);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 8);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.fill();
    });
  }
  ctx.restore();
}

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
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const centerX = r.x + r.width / 2;
  const maxTextWidth = Math.max(120, r.width - 48);

  if (cleanText && hasDate) {
    ctx.fillStyle = p.ink;
    ctx.font = '700 26px system-ui, -apple-system, sans-serif';
    ctx.fillText(cleanText, centerX, r.y + r.height / 2 - 14, maxTextWidth);

    ctx.fillStyle = p.mutedInk;
    ctx.font = '600 18px system-ui, -apple-system, sans-serif';
    ctx.fillText(e.dateText, centerX, r.y + r.height / 2 + 18, maxTextWidth);
  } else if (cleanText) {
    ctx.fillStyle = p.ink;
    ctx.font = '700 28px system-ui, -apple-system, sans-serif';
    ctx.fillText(cleanText, centerX, r.y + r.height / 2, maxTextWidth);
  } else if (hasDate) {
    ctx.fillStyle = p.mutedInk;
    ctx.font = '600 20px system-ui, -apple-system, sans-serif';
    ctx.fillText(e.dateText, centerX, r.y + r.height / 2, maxTextWidth);
  }
  ctx.restore();
}

export async function renderPhoto(slot: PhotoSlot, e: EditState, theme: ThemeId): Promise<HTMLCanvasElement> {
  const photoW = 720;
  const photoH = 540;
  const pad = 36;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 96 : 44;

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

  const frame = await renderFilteredFrame(slot, photoW, photoH, e.filter);
  ctx.drawImage(frame, pad, pad);

  // Subtle photo border inside frame
  ctx.strokeStyle = palette.innerBorder;
  ctx.lineWidth = theme === 'minimal' ? 1 : 2;
  ctx.strokeRect(pad, pad, photoW, photoH);

  drawTheme(ctx, theme, totalW, totalH);
  drawOverlay(
    ctx,
    e,
    { x: pad, y: pad + photoH + 6, width: photoW, height: footerH - 22 },
    theme,
  );
  return c;
}

export async function renderStrip(slots: PhotoSlot[], e: EditState, theme: ThemeId): Promise<HTMLCanvasElement> {
  const photoW = 640;
  const photoH = 480;
  const pad = 40;
  const gap = 24;
  const hasCaption = e.text.trim().length > 0 || e.includeDate;
  const footerH = hasCaption ? 108 : 52;

  const totalW = photoW + pad * 2;
  const totalH = pad + slots.length * photoH + Math.max(0, slots.length - 1) * gap + footerH;

  const c = document.createElement('canvas');
  c.width = totalW;
  c.height = totalH;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('render');

  const palette = THEME_PALETTES[theme];
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, totalW, totalH);

  for (let i = 0; i < slots.length; i++) {
    const y = pad + i * (photoH + gap);
    const frame = await renderFilteredFrame(slots[i], photoW, photoH, e.filter);
    ctx.drawImage(frame, pad, y);
    ctx.strokeStyle = palette.innerBorder;
    ctx.lineWidth = theme === 'minimal' ? 1 : 2;
    ctx.strokeRect(pad, y, photoW, photoH);
  }

  drawTheme(ctx, theme, totalW, totalH);
  drawOverlay(
    ctx,
    e,
    { x: pad, y: totalH - footerH + 4, width: photoW, height: footerH - 22 },
    theme,
  );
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
