/**
 * Photo shapes: a style can show each photo as torn paper, a perforated stamp, a polaroid, an arch,
 * an oval, a cloud or with wavy edges instead of a plain rectangle, optionally tilted and taped.
 * The photo is never stretched: the shape clips it (cover crop).
 */
import { TAU, seeded } from './paint';

export type PhotoShape = 'rect' | 'torn' | 'stamp' | 'polaroid' | 'arch' | 'oval' | 'cloud' | 'wavy';

export type PhotoLook = {
  shape: PhotoShape;
  /** degrees; photos alternate +tilt / -tilt */
  tilt?: number;
  /** sideways nudge as a fraction of the photo width; photos alternate left/right, like a loose collage */
  shift?: number;
  /** backing paper or rim color (torn, stamp, polaroid; a rim for arch/oval/cloud/wavy) */
  paper?: string;
  /** washi tape color across the top edge of each photo */
  tape?: string;
  /** color of triangular album corner mounts holding each photo */
  mounts?: string;
};

type C = CanvasRenderingContext2D;
type Rect = { x: number; y: number; w: number; h: number };

/** Path builders draw around the origin (the photo center). */
function tornPath(c: C, w: number, h: number, seed: number, amp: number) {
  const rnd = seeded(seed);
  const step = Math.max(6, w / 40);
  const j = () => (rnd() - 0.5) * amp * 2;
  c.beginPath();
  c.moveTo(-w / 2, -h / 2);
  for (let x = -w / 2; x < w / 2; x += step) c.lineTo(x, -h / 2 + j());
  for (let y = -h / 2; y < h / 2; y += step) c.lineTo(w / 2 + j(), y);
  for (let x = w / 2; x > -w / 2; x -= step) c.lineTo(x, h / 2 + j());
  for (let y = h / 2; y > -h / 2; y -= step) c.lineTo(-w / 2 + j(), y);
  c.closePath();
}

function stampPath(c: C, w: number, h: number) {
  const r = w * 0.02;
  const gap = r * 3.4;
  c.beginPath();
  c.rect(-w / 2, -h / 2, w, h);
  const holes = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0);
    const n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      c.moveTo(x + r, y);
      c.arc(x, y, r, 0, TAU);
    }
  };
  holes(-w / 2, -h / 2, w / 2, -h / 2);
  holes(w / 2, -h / 2 + gap, w / 2, h / 2 - gap);
  holes(-w / 2, h / 2, w / 2, h / 2);
  holes(-w / 2, -h / 2 + gap, -w / 2, h / 2 - gap);
}

function archPath(c: C, w: number, h: number) {
  const ry = Math.min(h * 0.45, w / 2);
  c.beginPath();
  c.moveTo(-w / 2, h / 2);
  c.lineTo(-w / 2, -h / 2 + ry);
  c.ellipse(0, -h / 2 + ry, w / 2, ry, 0, Math.PI, TAU);
  c.lineTo(w / 2, h / 2);
  c.closePath();
}

function ovalPath(c: C, w: number, h: number) {
  c.beginPath();
  c.ellipse(0, 0, w / 2, h / 2, 0, 0, TAU);
}

/** Union of bumps around an inner ellipse (nonzero fill/clip unions the subpaths). */
function cloudPath(c: C, w: number, h: number) {
  c.beginPath();
  c.ellipse(0, 0, w * 0.4, h * 0.36, 0, 0, TAU);
  const n = 14;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    const r = h * (0.15 + (i % 3) * 0.025);
    const x = Math.cos(a) * (w / 2 - r);
    const y = Math.sin(a) * (h / 2 - r);
    c.moveTo(x + r, y);
    c.arc(x, y, r, 0, TAU);
  }
}

function wavyPath(c: C, w: number, h: number) {
  const a = w * 0.012;
  const waves = 9;
  const f = (TAU * waves) / w;
  c.beginPath();
  for (let x = -w / 2; x <= w / 2; x += 4) c.lineTo(x, -h / 2 + Math.sin((x + w / 2) * f) * a);
  for (let y = -h / 2; y <= h / 2; y += 4) c.lineTo(w / 2 + Math.sin((y + h / 2) * f) * a, y);
  for (let x = w / 2; x >= -w / 2; x -= 4) c.lineTo(x, h / 2 + Math.sin((x + w / 2) * f) * a);
  for (let y = h / 2; y >= -h / 2; y -= 4) c.lineTo(-w / 2 + Math.sin((y + h / 2) * f) * a, y);
  c.closePath();
}

const OUTLINES: Partial<Record<PhotoShape, (c: C, w: number, h: number) => void>> = {
  arch: archPath,
  oval: ovalPath,
  cloud: cloudPath,
  wavy: wavyPath,
};

function softShadow(c: C, w: number) {
  c.shadowColor = 'rgba(0, 0, 0, 0.28)';
  c.shadowBlur = w * 0.025;
  c.shadowOffsetY = w * 0.01;
}

function tapeStrip(c: C, w: number, h: number, color: string, seed: number) {
  const tw = w * 0.24;
  const th = h * 0.09;
  c.save();
  c.translate(0, -h / 2 + th * 0.1);
  c.rotate(((seeded(seed)() - 0.5) * 10 * Math.PI) / 180);
  c.globalAlpha = 0.85;
  c.fillStyle = color;
  c.fillRect(-tw / 2, -th / 2, tw, th);
  c.globalAlpha = 1;
  c.restore();
}

/** Triangular paper corners, like an old photo album. */
function cornerMounts(c: C, w: number, h: number, color: string) {
  const s = Math.min(w, h) * 0.16;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = s * 0.12;
  c.shadowOffsetY = s * 0.04;
  c.fillStyle = color;
  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const x = (sx * w) / 2 + sx * s * 0.08;
    const y = (sy * h) / 2 + sy * s * 0.08;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x - sx * s, y);
    c.lineTo(x, y - sy * s);
    c.closePath();
    c.fill();
  }
  c.restore();
}

/**
 * Draws one photo cell in the style's shape. paint draws the photo (or a placeholder) filling r in
 * canvas coordinates. radius and border apply to the plain rectangle.
 */
export function drawShapedPhoto(
  ctx: C,
  paint: (c: C) => void,
  r: Rect,
  look: PhotoLook | undefined,
  index: number,
  radius = 0,
  border?: [string, number],
) {
  const shape = look?.shape ?? 'rect';
  const cx = r.x + r.w / 2;
  const cy = r.y + r.h / 2;
  const { w, h } = r;
  const seed = index * 17 + 3;
  const paper = look?.paper ?? '#FFFFFF';
  ctx.save();
  ctx.translate(cx + (look?.shift ? (index % 2 ? 1 : -1) * look.shift * w : 0), cy);
  if (look?.tilt) ctx.rotate((((index % 2 ? -1 : 1) * look.tilt) * Math.PI) / 180);

  // backing paper
  if (shape === 'torn' || shape === 'stamp' || shape === 'polaroid' || (look?.paper && OUTLINES[shape])) {
    ctx.save();
    softShadow(ctx, w);
    ctx.fillStyle = paper;
    if (shape === 'torn') {
      tornPath(ctx, w, h, seed + 1, w * 0.012);
      ctx.fill();
    } else if (shape === 'stamp') {
      stampPath(ctx, w, h);
      ctx.fill('evenodd');
    } else if (shape === 'polaroid') {
      ctx.fillRect(-w / 2, -h / 2, w, h);
    } else {
      const pad = w * 0.035;
      OUTLINES[shape]!(ctx, w + pad, h + pad);
      ctx.fill();
    }
    ctx.restore();
  }

  // photo clip
  ctx.save();
  if (shape === 'rect') {
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, radius);
  } else if (shape === 'torn') {
    const m = w * 0.028;
    tornPath(ctx, w - m * 2, h - m * 2, seed, w * 0.008);
  } else if (shape === 'stamp') {
    const m = w * 0.045;
    ctx.beginPath();
    ctx.rect(-w / 2 + m, -h / 2 + m, w - m * 2, h - m * 2);
  } else if (shape === 'polaroid') {
    const m = w * 0.04;
    const bottom = h * 0.17;
    ctx.beginPath();
    ctx.rect(-w / 2 + m, -h / 2 + m, w - m * 2, h - m - bottom);
  } else {
    OUTLINES[shape]!(ctx, w, h);
  }
  ctx.clip();
  ctx.translate(-cx, -cy);
  paint(ctx);
  ctx.restore();

  if (border) {
    const bw = Math.max(2, border[1] * 720);
    ctx.strokeStyle = border[0];
    ctx.lineWidth = bw;
    // shapes without an outline (torn, stamp, polaroid) get no border; stroking anyway would redraw
    // whatever path the photo's painter left behind
    if (shape === 'rect') {
      ctx.beginPath();
      ctx.roundRect(-w / 2 - bw / 2, -h / 2 - bw / 2, w + bw, h + bw, radius);
      ctx.stroke();
    } else if (OUTLINES[shape]) {
      OUTLINES[shape]!(ctx, w, h);
      ctx.stroke();
    }
  }
  if (look?.tape) tapeStrip(ctx, w, h, look.tape, seed);
  if (look?.mounts) cornerMounts(ctx, w, h, look.mounts);
  ctx.restore();
}
