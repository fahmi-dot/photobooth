/**
 * Frames built around the photo shape itself (torn paper, stamps, polaroids, arches, ovals, clouds,
 * wavy edges) or around something crossing the photos (caution tape). Few ornaments, none stacked.
 */
import type { StyleDef } from './styles';
import { dot, fill, seeded, unit, type Paint } from './paint';
import { artStyle } from './stickerFrames';

type C = CanvasRenderingContext2D;

const speckle = (c: C, w: number, h: number, seed: number, dark: string, light: string) => {
  const rnd = seeded(seed);
  for (let i = 0; i < (w * h) / 700; i++) {
    c.fillStyle = rnd() > 0.5 ? dark : light;
    dot(c, rnd() * w, rnd() * h, rnd() * 1.4 + 0.3);
  }
};

// ---------- backgrounds ----------

const asphalt: Paint = (c, w, h) => {
  fill(c, '#2B2B2E', w, h);
  speckle(c, w, h, 4, 'rgba(0, 0, 0, 0.35)', 'rgba(255, 255, 255, 0.12)');
};

const kraft: Paint = (c, w, h) => {
  fill(c, '#C9A67A', w, h);
  speckle(c, w, h, 8, 'rgba(90, 60, 25, 0.25)', 'rgba(255, 240, 210, 0.25)');
};

const postmarks: Paint = (c, w, h) => {
  fill(c, '#DCEBF5', w, h);
  const u = unit(w);
  c.strokeStyle = 'rgba(30, 64, 175, 0.18)';
  c.lineWidth = Math.max(1.5, u * 0.003);
  for (let y = u * 0.1; y < h; y += u * 0.5) {
    for (let k = 0; k < 5; k++) {
      c.beginPath();
      for (let x = 0; x <= w; x += 6) {
        const yy = y + k * u * 0.018 + Math.sin(x * 0.03) * u * 0.008;
        if (x) c.lineTo(x, yy);
        else c.moveTo(x, yy);
      }
      c.stroke();
    }
  }
};

const linen: Paint = (c, w, h) => {
  fill(c, '#EFE7DA', w, h);
  c.strokeStyle = 'rgba(120, 100, 70, 0.07)';
  c.lineWidth = 1;
  c.beginPath();
  for (let x = 0; x < w; x += 4) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  c.stroke();
};

const burgundy: Paint = (c, w, h) => {
  fill(c, '#5B1A2B', w, h);
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.7);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};

const pastelSky: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#BFE3FF');
  g.addColorStop(1, '#FBD3E9');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rnd = seeded(12);
  c.fillStyle = 'rgba(255, 255, 255, 0.8)';
  for (let i = 0; i < (w * h) / 9000; i++) dot(c, rnd() * w, rnd() * h, rnd() * 2 + 0.5);
};

const retroWaves: Paint = (c, w, h) => {
  fill(c, '#FDBA74', w, h);
  const u = unit(w);
  const cols = ['#FB923C', '#F97316'];
  for (let y = 0, k = 0; y < h + u * 0.1; y += u * 0.08, k++) {
    c.fillStyle = cols[k % 2];
    c.beginPath();
    c.moveTo(0, y);
    for (let x = 0; x <= w; x += 6) c.lineTo(x, y + Math.sin(x * 0.025 + k) * u * 0.015);
    c.lineTo(w, y + u * 0.035);
    for (let x = w; x >= 0; x -= 6) c.lineTo(x, y + u * 0.035 + Math.sin(x * 0.025 + k) * u * 0.015);
    c.closePath();
    c.fill();
  }
};

// ---------- crossing elements ----------

/** Caution tape bands laid across the whole strip, over the photos. bands: [height fraction, degrees]. */
const cautionTape =
  (texts: string[], bands: Array<[number, number]>): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const bh = u * 0.07;
    const len = Math.hypot(w, h) * 1.3;
    bands.forEach(([fy, deg], i) => {
      c.save();
      c.translate(w / 2, fy * h);
      c.rotate((deg * Math.PI) / 180);
      c.shadowColor = 'rgba(0, 0, 0, 0.4)';
      c.shadowBlur = u * 0.02;
      c.shadowOffsetY = u * 0.008;
      c.fillStyle = '#FACC15';
      c.fillRect(-len / 2, -bh / 2, len, bh);
      c.shadowColor = 'transparent';
      c.fillStyle = '#111111';
      c.fillRect(-len / 2, -bh / 2, len, bh * 0.1);
      c.fillRect(-len / 2, bh / 2 - bh * 0.1, len, bh * 0.1);
      c.font = `${Math.round(bh * 0.5)}px "Bungee", "Anton", sans-serif`;
      c.textBaseline = 'middle';
      const text = texts[i % texts.length];
      const tw = c.measureText(text).width || bh * text.length * 0.6;
      for (let x = -len / 2; x < len / 2; x += tw) c.fillText(text, x, bh * 0.03);
      c.restore();
    });
  };

// ---------- styles ----------

export const shapeStyles: StyleDef[] = [
  artStyle({ id: 'police-line', label: 'Police Line', category: 'casual', paper: '#2B2B2E', ink: '#FFFFFF', muted: '#FACC15', photoRadius: 0,
    photo: { shape: 'rect', tilt: 1.5 },
    fonts: ['Bungee'],
    background: asphalt,
    overlay: cautionTape(['AWAS BAPER  ✕  DILARANG MOVE ON  ✕  ', 'AREA KANGEN  ✕  JAGA JARAK HATI  ✕  '], [[0.2, -11], [0.58, 8]]),
    art: [] }),
  artStyle({ id: 'sobekan', label: 'Sobekan Kertas', category: 'casual', paper: '#C9A67A', ink: '#2B1D0E', muted: '#3B2208', photoRadius: 0, footer: 0.17,
    photo: { shape: 'torn', tilt: 2, paper: '#FFFDF7', tape: '#F9A8D4' },
    background: kraft,
    art: [{ word: 'catatan kecil kita', font: 'Permanent Marker', look: 'flat', color: '#2B1D0E', outline: '#2B1D0E', at: 'foot', size: 0.055, rot: -2 }] }),
  artStyle({ id: 'perangko', label: 'Perangko', category: 'vintage', paper: '#DCEBF5', ink: '#172554', muted: '#1E40AF', photoRadius: 0, footer: 0.17,
    photo: { shape: 'stamp', tilt: 2, paper: '#FFFFFF' },
    background: postmarks,
    art: [{ word: 'Dikirim dengan cinta', font: 'Special Elite', look: 'flat', color: '#172554', outline: '#172554', at: 'foot', size: 0.05 }] }),
  artStyle({ id: 'polaroid-kita', label: 'Polaroid', category: 'casual', paper: '#EFE7DA', ink: '#2B1D0E', muted: '#6B4A1E', photoRadius: 0, footer: 0.17,
    photo: { shape: 'polaroid', tilt: 3.5, tape: '#FDE68A' },
    background: linen,
    art: [{ word: 'our days', font: 'Permanent Marker', look: 'flat', color: '#2B1D0E', outline: '#2B1D0E', at: 'foot', size: 0.065, rot: -3 }] }),
  artStyle({ id: 'lengkung', label: 'Lengkung', category: 'elegan', paper: '#EFE6DA', ink: '#3B2A1A', muted: '#7C5C3B', photoRadius: 0, footer: 0.17,
    photo: { shape: 'arch', paper: '#FFFFFF' },
    background: (c, w, h) => fill(c, '#EFE6DA', w, h),
    art: [{ word: 'Momen Kita', font: 'Abril Fatface', look: 'flat', color: '#7C5C3B', outline: '#7C5C3B', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'cameo', label: 'Cameo', category: 'elegan', paper: '#5B1A2B', ink: '#FFFFFF', muted: '#E9C46A', photoRadius: 0, footer: 0.17,
    photo: { shape: 'oval', paper: '#E9C46A' },
    background: burgundy,
    art: [{ word: 'Potret Kita', font: 'Abril Fatface', look: 'flat', color: '#E9C46A', outline: '#E9C46A', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'awan', label: 'Di Atas Awan', category: 'manis', paper: '#FBD3E9', ink: '#3B1F4A', muted: '#7E22CE', photoRadius: 0, footer: 0.18,
    photo: { shape: 'cloud', paper: '#FFFFFF' },
    background: pastelSky,
    art: [{ word: 'di atas awan', font: 'Pacifico', color: '#93C5FD', outline: '#1E3A8A', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'ombak', label: 'Ombak', category: 'casual', paper: '#FDBA74', ink: '#3A1203', muted: '#7C2D12', photoRadius: 0, footer: 0.18,
    photo: { shape: 'wavy', paper: '#FFF7ED' },
    background: retroWaves,
    art: [{ word: 'hari santai', font: 'Lobster', look: 'retro', color: '#FFF7ED', outline: '#7C2D12', at: 'foot', size: 0.07 }] }),
];

