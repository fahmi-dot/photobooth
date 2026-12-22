import { describe, it, expect } from 'vitest';
import { personBox, placeInHalf, MERGE_W, MERGE_H } from '../domain/merge';

function maskWith(w: number, h: number, x0: number, x1: number, y0: number, y1: number): Float32Array {
  const m = new Float32Array(w * h);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) m[y * w + x] = 1;
  return m;
}

describe('personBox', () => {
  it('returns bounding box of confident pixels', () => {
    expect(personBox(maskWith(10, 10, 2, 5, 3, 9), 10, 10)).toEqual({ x: 2, y: 3, w: 4, h: 7 });
  });

  it('returns null when no person', () => {
    expect(personBox(new Float32Array(100), 10, 10)).toBeNull();
  });
});

describe('placeInHalf', () => {
  const box = { x: 0, y: 0, w: 100, h: 200 };

  it('puts box bottom on canvas bottom, centered in left half, 85% tall', () => {
    const r = placeInHalf(box, 100, 200, 0, 1280, 960);
    const scale = r.w / 100;
    expect(r.y + (box.y + box.h) * scale).toBeCloseTo(960);
    expect(r.x + (box.x + box.w / 2) * scale).toBeCloseTo(320);
    expect(box.h * scale).toBeCloseTo(0.85 * 960);
  });

  it('centers in right half for half 1', () => {
    const r = placeInHalf(box, 100, 200, 1, 1280, 960);
    const scale = r.w / 100;
    expect(r.x + (box.x + box.w / 2) * scale).toBeCloseTo(960);
  });

  it('clamps wide box to fit inside its half', () => {
    const wide = { x: 0, y: 0, w: 600, h: 100 };
    const r = placeInHalf(wide, 600, 100, 0, 1280, 960);
    expect(wide.w * (r.w / 600)).toBeLessThanOrEqual(0.95 * 640 + 1e-6);
  });

  it('exports 1280x960 output size', () => {
    expect([MERGE_W, MERGE_H]).toEqual([1280, 960]);
  });
});
