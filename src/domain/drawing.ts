import { doodleSvg } from './stickers';
import type { StickerColor } from './types';

export type Stroke = { color: StickerColor; width: number; points: [number, number][] };

const r1 = (n: number) => +n.toFixed(1);

export function strokePath(points: [number, number][]): string {
  const [first, ...rest] = points;
  // a single tap still needs a segment to draw a round dot
  const tail = rest.length ? rest : [[first[0] + 0.1, first[1]] as [number, number]];
  return `<path d="M${r1(first[0])} ${r1(first[1])} ${tail.map(([x, y]) => `L${r1(x)} ${r1(y)}`).join(' ')}"/>`;
}

// SVG of the strokes in the same hand-drawn style as the doodle stickers, cropped to a square
// around the ink (so it scales like other square stickers); null when nothing was drawn.
export function drawingSvg(strokes: Stroke[], seed: number): string | null {
  const drawn = strokes.filter((s) => s.points.length > 0);
  if (drawn.length === 0) return null;
  const xs = drawn.flatMap((s) => s.points.map((p) => p[0]));
  const ys = drawn.flatMap((s) => s.points.map((p) => p[1]));
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const w = Math.max(...xs) - minX;
  const h = Math.max(...ys) - minY;
  // room for the outline (2.2x line width) plus wobble
  const pad = Math.max(...drawn.map((s) => s.width)) * 1.2 + 12;
  const size = Math.max(w, h) + pad * 2;
  const box = { x: minX + w / 2 - size / 2, y: minY + h / 2 - size / 2, size };
  return doodleSvg(
    drawn.map((s) => ({ shapes: strokePath(s.points), color: s.color, width: s.width })),
    seed,
    box,
  );
}

export function svgDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
