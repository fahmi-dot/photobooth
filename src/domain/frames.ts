export type Hole = { x: number; y: number; w: number; h: number };
/** pan is an offset as a fraction of hole size */
export type FramePos = { panX: number; panY: number; zoom: number };

export const DEFAULT_FRAME_POS: FramePos = { panX: 0, panY: 0, zoom: 1 };
const MIN_ZOOM = 1;
const MAX_ZOOM = 3;

/** Transparent (alpha < 128) 4-connected regions ≥ 2% of the image, ordered in rows. */
export function detectHoles(alpha: Uint8ClampedArray, w: number, h: number): Hole[] {
  const minArea = w * h * 0.02;
  const visited = new Uint8Array(w * h);
  const stack: number[] = [];
  const holes: Hole[] = [];

  for (let start = 0; start < w * h; start++) {
    if (visited[start] || alpha[start] >= 128) continue;
    visited[start] = 1;
    stack.push(start);
    let count = 0;
    let x0 = w, y0 = h, x1 = -1, y1 = -1;
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const y = (i - x) / w;
      count++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      const push = (n: number) => {
        if (!visited[n] && alpha[n] < 128) {
          visited[n] = 1;
          stack.push(n);
        }
      };
      if (x > 0) push(i - 1);
      if (x < w - 1) push(i + 1);
      if (y > 0) push(i - w);
      if (y < h - 1) push(i + w);
    }
    if (count >= minArea) holes.push({ x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }

  const cy = (o: Hole) => o.y + o.h / 2;
  holes.sort((a, b) => cy(a) - cy(b));
  const rows: Hole[][] = [];
  for (const hole of holes) {
    const row = rows[rows.length - 1];
    const first = row?.[0];
    if (first && Math.abs(cy(hole) - cy(first)) <= Math.min(hole.h, first.h) / 2) row.push(hole);
    else rows.push([hole]);
  }
  return rows.flatMap((row) => row.sort((a, b) => a.x - b.x));
}

/** Where to draw the photo: cover-fit × zoom, centered on the hole, shifted by pan. */
export function coverRect(photoW: number, photoH: number, hole: Hole, pos: FramePos): Hole {
  const scale = Math.max(hole.w / photoW, hole.h / photoH) * pos.zoom;
  const w = photoW * scale;
  const h = photoH * scale;
  return {
    x: hole.x + (hole.w - w) / 2 + pos.panX * hole.w,
    y: hole.y + (hole.h - h) / 2 + pos.panY * hole.h,
    w,
    h,
  };
}

/** Clamp zoom to 1..3 and pan so the photo always covers the hole. */
export function clampPan(photoW: number, photoH: number, hole: Hole, pos: FramePos): FramePos {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, pos.zoom));
  const r = coverRect(photoW, photoH, hole, { panX: 0, panY: 0, zoom });
  const maxX = (r.w - hole.w) / 2 / hole.w;
  const maxY = (r.h - hole.h) / 2 / hole.h;
  // + 0 turns -0 into 0
  const clamp = (v: number, m: number) => Math.min(m, Math.max(-m, v)) + 0;
  return { panX: clamp(pos.panX, maxX), panY: clamp(pos.panY, maxY), zoom };
}
