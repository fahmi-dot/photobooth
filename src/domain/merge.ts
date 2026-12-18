import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';
import { canvasToBlob, drawBackground } from './render';
import type { PhotoSlot, ThemeId } from './types';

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

let segmenterPromise: Promise<ImageSegmenter> | null = null;

function getSegmenter(): Promise<ImageSegmenter> {
  if (!segmenterPromise) {
    segmenterPromise = FilesetResolver.forVisionTasks('/mediapipe/wasm')
      .then((fileset) =>
        ImageSegmenter.createFromOptions(fileset, {
          baseOptions: { modelAssetPath: '/mediapipe/selfie_segmenter.tflite' },
          runningMode: 'IMAGE',
          outputConfidenceMasks: true,
          outputCategoryMask: false,
        }),
      )
      .catch((err) => {
        segmenterPromise = null; // allow retry next session
        throw err;
      });
  }
  return segmenterPromise;
}

type Cutout = { canvas: HTMLCanvasElement; box: Box };

/** Person cut out of the image with mask confidence as alpha; null if no person or segmenter fails. */
async function cutOut(img: ImageBitmap): Promise<Cutout | null> {
  try {
    const segmenter = await getSegmenter();
    const result = segmenter.segment(img);
    const mask = result.confidenceMasks?.[0];
    if (!mask) {
      result.close();
      return null;
    }
    const conf = mask.getAsFloat32Array();
    const box = personBox(conf, mask.width, mask.height);
    if (!box) {
      result.close();
      return null;
    }
    const c = document.createElement('canvas');
    c.width = mask.width;
    c.height = mask.height;
    const ctx = c.getContext('2d');
    if (!ctx) throw new Error('canvas');
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const data = ctx.getImageData(0, 0, c.width, c.height);
    for (let i = 0; i < conf.length; i++) data.data[i * 4 + 3] = Math.round(conf[i] * 255);
    ctx.putImageData(data, 0, 0);
    result.close();
    return { canvas: c, box };
  } catch {
    return null;
  }
}

function drawCoverHalf(ctx: CanvasRenderingContext2D, img: ImageBitmap, half: 0 | 1, outW: number, outH: number) {
  const halfW = outW / 2;
  const scale = Math.max(halfW / img.width, outH / img.height);
  const sw = halfW / scale;
  const sh = outH / scale;
  ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, half * halfW, 0, halfW, outH);
}

async function mergeOne(a: PhotoSlot, b: PhotoSlot, theme: ThemeId, index: number): Promise<PhotoSlot> {
  const [imgA, imgB] = await Promise.all([createImageBitmap(a.blob), createImageBitmap(b.blob)]);
  const c = document.createElement('canvas');
  c.width = MERGE_W;
  c.height = MERGE_H;
  const ctx = c.getContext('2d');
  if (!ctx) throw new Error('canvas');

  const cutA = await cutOut(imgA);
  const cutB = cutA ? await cutOut(imgB) : null;
  if (cutA && cutB) {
    drawBackground(ctx, theme, MERGE_W, MERGE_H);
    ([cutA, cutB] as const).forEach((cut, half) => {
      const r = placeInHalf(cut.box, cut.canvas.width, cut.canvas.height, half as 0 | 1, MERGE_W, MERGE_H);
      ctx.drawImage(cut.canvas, r.x, r.y, r.w, r.h);
    });
  } else {
    drawCoverHalf(ctx, imgA, 0, MERGE_W, MERGE_H);
    drawCoverHalf(ctx, imgB, 1, MERGE_W, MERGE_H);
  }
  imgA.close();
  imgB.close();

  return {
    id: `together-${index}-${Date.now()}`,
    blob: await canvasToBlob(c, 'jpeg'),
    capturedAt: Date.now(),
    width: MERGE_W,
    height: MERGE_H,
  };
}

/** Merge each a[i] (left) with b[i] (right) into one frame; falls back to a split when no person is found. */
export async function mergePairs(a: PhotoSlot[], b: PhotoSlot[], theme: ThemeId): Promise<PhotoSlot[]> {
  const out: PhotoSlot[] = [];
  for (let i = 0; i < a.length; i++) out.push(await mergeOne(a[i], b[i], theme, i));
  return out;
}
