export type Box = { x: number; y: number; w: number; h: number };

export const MERGE_W = 1280;
export const MERGE_H = 960;

/** Bounding box of mask pixels with confidence >= threshold; null if under 1% pass. */
export function personBox(mask: Float32Array, w: number, h: number, threshold = 0.5): Box | null {
  let minX = w, minY = h, maxX = -1, maxY = -1, count = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (mask[y * w + x] < threshold) continue;
      count++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (count < w * h * 0.01) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** Where to draw the whole source image so the person's box sits centered in its half, bottom-aligned. */
export function placeInHalf(box: Box, srcW: number, srcH: number, half: 0 | 1, outW: number, outH: number): Box {
  const halfW = outW / 2;
  const scale = Math.min((0.85 * outH) / box.h, (0.95 * halfW) / box.w);
  const centerX = half * halfW + halfW / 2;
  return {
    x: centerX - (box.x + box.w / 2) * scale,
    y: outH - (box.y + box.h) * scale,
    w: srcW * scale,
    h: srcH * scale,
  };
}
