/** Low-level canvas drawing shared by the style registry and the sticker frames. */

export type Paint = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

// Deterministic pseudo-random so the same session always renders the same paper texture/edges.
export function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return s / 0x7fffffff;
  };
}

// ---------- drawing primitives (no ctx.scale: keep to calls every canvas and the test stub have) ----------

export const TAU = Math.PI * 2;

export function fill(ctx: CanvasRenderingContext2D, color: string, w: number, h: number) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
}

export function vGradient(ctx: CanvasRenderingContext2D, top: string, bottom: string, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** heart centered on x, top at y, size s */
export function heart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.3);
  ctx.bezierCurveTo(x, y, x - s * 0.5, y, x - s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x - s * 0.5, y + s * 0.6, x, y + s * 0.78, x, y + s);
  ctx.bezierCurveTo(x, y + s * 0.78, x + s * 0.5, y + s * 0.6, x + s * 0.5, y + s * 0.3);
  ctx.bezierCurveTo(x + s * 0.5, y, x, y, x, y + s * 0.3);
  ctx.closePath();
  ctx.fill();
}

export function star(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, points = 5, inner = 0.45) {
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

export function dot(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, TAU);
  ctx.fill();
}

export function bow(ctx: CanvasRenderingContext2D, cx: number, cy: number, s: number, color: string, knot: string) {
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

/** ornament size base: wide canvases (grid 1384, LDR 1180) keep strip-sized ornaments instead of covering photos */
export const unit = (w: number) => Math.min(w, 720);

/** spots down both sides of tall frames, alternating left/right, between the corners */
export const sideSpots = (w: number, h: number, inset: number): Array<[number, number, number]> => {
  const out: Array<[number, number, number]> = [];
  for (let y = h * 0.22, i = 0; y < h * 0.82; y += Math.max(260, w * 0.55), i++) {
    out.push(i % 2 ? [w - inset, y, -1] : [inset, y, 1]);
  }
  return out;
};

// ---------- background patterns ----------

export function gingham(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, band: string) {
  fill(ctx, base, w, h);
  const step = 28;
  ctx.fillStyle = band;
  for (let x = 0; x < w; x += step * 2) ctx.fillRect(x, 0, step, h);
  for (let y = 0; y < h; y += step * 2) ctx.fillRect(0, y, w, step);
}

export function polka(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string, r = 6, step = 34) {
  fill(ctx, base, w, h);
  ctx.fillStyle = color;
  for (let row = 0, y = step / 2; y < h + step; y += step, row++) {
    for (let x = row % 2 ? step : step / 2; x < w + step; x += step) dot(ctx, x, y, r);
  }
}

export function diagonalStripes(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string) {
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

export function checker(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, color: string, size = 30) {
  fill(ctx, base, w, h);
  ctx.fillStyle = color;
  for (let y = 0, r = 0; y < h; y += size, r++) {
    for (let x = (r % 2) * size; x < w; x += size * 2) ctx.fillRect(x, y, size, size);
  }
}

