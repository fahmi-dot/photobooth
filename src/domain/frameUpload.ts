import { detectHoles } from './frames';
import type { CustomFrame } from './types';

const NOT_PNG = 'File harus PNG.';
const TOO_BIG = 'Ukuran maksimal 10 MB dan sisi terpanjang 4000 px.';
const NO_HOLES = 'Tidak ada kotak transparan di PNG ini.';
const MAX_BYTES = 10 * 1024 * 1024;
const MAX_SIDE = 4000;

export function validateFrameFile(type: string, size: number, w: number, h: number): string | null {
  if (type !== 'image/png') return NOT_PNG;
  if (size > MAX_BYTES || Math.max(w, h) > MAX_SIDE) return TOO_BIG;
  return null;
}

export async function frameFromFile(file: File): Promise<CustomFrame> {
  // type and byte size first, so an oversized file is never decoded
  const early = validateFrameFile(file.type, file.size, 0, 0);
  if (early) throw new Error(early);
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error(NOT_PNG);
  }
  try {
    const { width, height } = bmp;
    const err = validateFrameFile(file.type, file.size, width, height);
    if (err) throw new Error(err);
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error(NOT_PNG);
    ctx.drawImage(bmp, 0, 0);
    const rgba = ctx.getImageData(0, 0, width, height).data;
    const alpha = new Uint8ClampedArray(width * height);
    for (let i = 0; i < alpha.length; i++) alpha[i] = rgba[i * 4 + 3];
    const holes = detectHoles(alpha, width, height);
    if (!holes.length) throw new Error(NO_HOLES);
    return {
      id: crypto.randomUUID?.() ?? `frame-${Date.now()}`,
      name: file.name.replace(/\.png$/i, ''),
      blob: file,
      width,
      height,
      holes,
      createdAt: Date.now(),
    };
  } finally {
    bmp.close();
  }
}
