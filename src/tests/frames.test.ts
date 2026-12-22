import { describe, it, expect } from 'vitest';
import { clampPan, coverRect, detectHoles } from '../domain/frames';
import { validateFrameFile } from '../domain/frameUpload';

function alphaWith(w: number, h: number, rects: Array<[number, number, number, number]>): Uint8ClampedArray {
  const a = new Uint8ClampedArray(w * h).fill(255);
  for (const [x0, y0, rw, rh] of rects) {
    for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) a[y * w + x] = 0;
  }
  return a;
}

describe('detectHoles', () => {
  it('finds one transparent box', () => {
    expect(detectHoles(alphaWith(100, 100, [[10, 10, 50, 50]]), 100, 100)).toEqual([{ x: 10, y: 10, w: 50, h: 50 }]);
  });

  it('orders rows top to bottom, left to right within a row', () => {
    const holes = detectHoles(
      alphaWith(100, 100, [
        [55, 5, 30, 30],
        [5, 55, 80, 30],
        [5, 5, 30, 30],
      ]),
      100,
      100,
    );
    expect(holes.map((h) => [h.x, h.y])).toEqual([
      [5, 5],
      [55, 5],
      [5, 55],
    ]);
  });

  it('ignores regions under 2% of the image', () => {
    expect(detectHoles(alphaWith(100, 100, [[0, 0, 1, 100]]), 100, 100)).toEqual([]);
  });

  it('returns nothing for an opaque image', () => {
    expect(detectHoles(alphaWith(50, 50, []), 50, 50)).toEqual([]);
  });
});

describe('coverRect / clampPan', () => {
  const hole = { x: 0, y: 0, w: 100, h: 100 };

  it('cover-fits and centers the photo on the hole', () => {
    const r = coverRect(400, 300, hole, { panX: 0, panY: 0, zoom: 1 });
    expect(r.h).toBeCloseTo(100);
    expect(r.w).toBeCloseTo(133.33, 1);
    expect(r.x).toBeCloseTo(-16.67, 1);
  });

  it('clamps pan so the photo still covers the hole', () => {
    const p = clampPan(400, 300, hole, { panX: 5, panY: -5, zoom: 1 });
    const r = coverRect(400, 300, hole, p);
    expect(r.x).toBeLessThanOrEqual(hole.x + 1e-9);
    expect(r.x + r.w).toBeGreaterThanOrEqual(hole.x + hole.w - 1e-9);
    expect(r.y).toBeLessThanOrEqual(hole.y + 1e-9);
    expect(r.y + r.h).toBeGreaterThanOrEqual(hole.y + hole.h - 1e-9);
  });

  it('forces pan to 0 when a square photo fits exactly at zoom 1', () => {
    expect(clampPan(200, 200, hole, { panX: 0.4, panY: 0.4, zoom: 1 })).toEqual({ panX: 0, panY: 0, zoom: 1 });
  });

  it('keeps zoom within 1..3', () => {
    expect(clampPan(200, 200, hole, { panX: 0, panY: 0, zoom: 9 }).zoom).toBe(3);
    expect(clampPan(200, 200, hole, { panX: 0, panY: 0, zoom: 0.2 }).zoom).toBe(1);
  });
});

describe('validateFrameFile', () => {
  it('rejects non-PNG files', () => {
    expect(validateFrameFile('image/jpeg', 1, 10, 10)).toBe('File harus PNG.');
  });

  it('rejects files over 10 MB or 4000 px', () => {
    const msg = 'Ukuran maksimal 10 MB dan sisi terpanjang 4000 px.';
    expect(validateFrameFile('image/png', 10 * 1024 * 1024 + 1, 10, 10)).toBe(msg);
    expect(validateFrameFile('image/png', 1, 4001, 10)).toBe(msg);
    expect(validateFrameFile('image/png', 1, 10, 4001)).toBe(msg);
  });

  it('accepts a valid PNG', () => {
    expect(validateFrameFile('image/png', 10 * 1024 * 1024, 4000, 4000)).toBeNull();
  });
});
