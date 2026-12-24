/**
 * Pattern frames: full-bleed illustrated repeats (marble, cow print, 70s flowers, cats, bunnies, pixel
 * hearts...) drawn by code. The caption sits on a solid paper panel so it stays readable on a busy repeat.
 */
import type { StyleDef } from './styles';
import { TAU, bow, dot, fill, heart, seeded, star, unit, type Paint } from './paint';

type C = CanvasRenderingContext2D;

// ---------- helpers ----------

/** Staggered grid of motifs with a little seeded jitter; each motif is drawn around its own origin. */
function scatter(c: C, w: number, h: number, step: number, seed: number, motif: (i: number, rnd: () => number) => void, jitter = 0.18) {
  const rnd = seeded(seed);
  let i = 0;
  for (let row = 0, y = step * 0.4; y < h + step; y += step * 0.86, row++) {
    for (let x = row % 2 ? step / 2 : 0; x < w + step; x += step) {
      c.save();
      c.translate(x + (rnd() - 0.5) * step * jitter, y + (rnd() - 0.5) * step * jitter);
      motif(i++, rnd);
      c.restore();
    }
  }
}

/** Solid paper panel behind the caption area, so the caption meets AA whatever the repeat is. */
function captionPanel(c: C, w: number, h: number, paper: string, edge: string) {
  const u = unit(w);
  const ph = u * 0.155;
  const m = u * 0.035;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.18)';
  c.shadowBlur = u * 0.02;
  c.fillStyle = paper;
  c.beginPath();
  c.roundRect(m, h - ph - u * 0.02, w - m * 2, ph, u * 0.03);
  c.fill();
  c.restore();
  c.strokeStyle = edge;
  c.lineWidth = Math.max(2, u * 0.005);
  c.setLineDash([u * 0.018, u * 0.012]);
  c.beginPath();
  c.roundRect(m + u * 0.012, h - ph - u * 0.008, w - m * 2 - u * 0.024, ph - u * 0.024, u * 0.022);
  c.stroke();
  c.setLineDash([]);
}

/**
 * Smooth flowing field (domain-warped sines) rendered at quarter resolution and scaled up, for marble
 * and liquid swirls. Falls back to the base color where there is no DOM canvas (unit tests).
 */
function flowField(c: C, w: number, h: number, base: string, color: (t: number, q: number) => [number, number, number], scale: number) {
  fill(c, base, w, h);
  if (typeof document === 'undefined') return;
  const sw = Math.max(1, Math.ceil(w / 4));
  const sh = Math.max(1, Math.ceil(h / 4));
  const off = document.createElement('canvas');
  off.width = sw;
  off.height = sh;
  const o = off.getContext('2d');
  if (!o || typeof o.createImageData !== 'function') return;
  const img = o.createImageData(sw, sh);
  const k = (4 / scale) * 0.012;
  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      const nx = x * k;
      const ny = y * k;
      const q = Math.sin(nx * 1.7 + Math.sin(ny * 1.3) * 1.8) + Math.sin(ny * 2.1 + Math.sin(nx * 0.9 + 1.3) * 1.6);
      const t = Math.sin((nx + q * 1.25) * 3 + ny * 1.6);
      const [r, g, b] = color(t, q);
      const i = (y * sw + x) * 4;
      img.data[i] = r;
      img.data[i + 1] = g;
      img.data[i + 2] = b;
      img.data[i + 3] = 255;
    }
  }
  o.putImageData(img, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(off, 0, 0, w, h);
}

const hex = (s: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)) as [number, number, number];
const mix = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

function hsl(hue: number, s: number, l: number): [number, number, number] {
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => {
    const k = (n + hue * 12) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return [f(0), f(8), f(4)];
}

/** Closed wobbly blob through n seeded points, smoothed with quadratic curves. */
function blob(c: C, r: number, rnd: () => number, n = 9) {
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU;
    const rr = r * (0.65 + rnd() * 0.55);
    return [Math.cos(a) * rr * 1.25, Math.sin(a) * rr] as const;
  });
  c.beginPath();
  const mid = (i: number) => {
    const [ax, ay] = pts[i % n];
    const [bx, by] = pts[(i + 1) % n];
    return [(ax + bx) / 2, (ay + by) / 2] as const;
  };
  c.moveTo(...mid(0));
  for (let i = 1; i <= n; i++) c.quadraticCurveTo(pts[i % n][0], pts[i % n][1], ...mid(i));
  c.closePath();
}

function roundFlower(c: C, r: number, petals: number, petal: string, center: string) {
  c.fillStyle = petal;
  for (let i = 0; i < petals; i++) {
    const a = (i / petals) * TAU;
    dot(c, Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.46);
  }
  c.fillStyle = center;
  dot(c, 0, 0, r * 0.36);
}

function face(c: C, r: number, ink: string) {
  c.fillStyle = ink;
  dot(c, -r * 0.32, -r * 0.12, r * 0.11);
  dot(c, r * 0.32, -r * 0.12, r * 0.11);
  c.strokeStyle = ink;
  c.lineWidth = r * 0.1;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(0, r * 0.05, r * 0.36, 0.2 * Math.PI, 0.8 * Math.PI);
  c.stroke();
}

function daisy(c: C, r: number, center: string, smile: boolean) {
  c.fillStyle = '#FFFFFF';
  c.strokeStyle = '#3B2A14';
  c.lineWidth = r * 0.07;
  for (let i = 0; i < 10; i++) {
    c.save();
    c.rotate((i / 10) * TAU);
    c.beginPath();
    c.ellipse(0, -r * 0.6, r * 0.2, r * 0.42, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.restore();
  }
  c.fillStyle = center;
  dot(c, 0, 0, r * 0.38);
  c.stroke();
  if (smile) face(c, r * 0.38, '#3B2A14');
}

const PIXEL_HEART = ['..KK.KK..', '.KHHKHHK.', 'KHWHHHHHK', 'KHHHHHHHK', '.KHHHHHK.', '..KHHHK..', '...KHK...', '....K....'];

function pixelArt(c: C, map: string[], px: number, colors: Record<string, string>) {
  const ox = (-map[0].length * px) / 2;
  const oy = (-map.length * px) / 2;
  map.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (!colors[ch]) return;
      c.fillStyle = colors[ch];
      c.fillRect(ox + x * px, oy + y * px, px + 0.5, px + 0.5);
    }),
  );
}

function catFace(c: C, r: number, fur: string, eye: string, line: string) {
  c.fillStyle = fur;
  c.strokeStyle = line;
  c.lineWidth = r * 0.08;
  c.beginPath();
  c.moveTo(-r * 0.85, -r * 0.2);
  c.lineTo(-r * 0.7, -r * 1.05);
  c.lineTo(-r * 0.25, -r * 0.72);
  c.lineTo(r * 0.25, -r * 0.72);
  c.lineTo(r * 0.7, -r * 1.05);
  c.lineTo(r * 0.85, -r * 0.2);
  c.ellipse(0, 0, r, r * 0.82, 0, 0, Math.PI);
  c.closePath();
  c.fill();
  if (fur !== line) c.stroke();
  c.fillStyle = eye;
  dot(c, -r * 0.38, -r * 0.08, r * 0.16);
  dot(c, r * 0.38, -r * 0.08, r * 0.16);
  c.fillStyle = '#F9A8D4';
  heart(c, 0, r * 0.08, r * 0.16);
  c.strokeStyle = eye;
  c.lineWidth = r * 0.05;
  c.beginPath();
  for (const s of [-1, 1]) {
    c.moveTo(s * r * 0.55, r * 0.25);
    c.lineTo(s * r * 1.15, r * 0.18);
    c.moveTo(s * r * 0.55, r * 0.35);
    c.lineTo(s * r * 1.12, r * 0.42);
  }
  c.stroke();
}

function bunny(c: C, r: number) {
  c.fillStyle = '#FFFFFF';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * r * 0.38, -r * 1.05, r * 0.24, r * 0.7, s * 0.18, 0, TAU);
    c.fill();
  }
  c.beginPath();
  c.ellipse(0, 0, r * 0.82, r * 0.68, 0, 0, TAU);
  c.fill();
  c.fillStyle = '#FBCFE8';
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(s * r * 0.38, -r * 1.05, r * 0.11, r * 0.48, s * 0.18, 0, TAU);
    c.fill();
  }
  c.fillStyle = '#1F1B16';
  dot(c, -r * 0.3, -r * 0.05, r * 0.08);
  dot(c, r * 0.3, -r * 0.05, r * 0.08);
  c.fillStyle = '#F472B6';
  dot(c, 0, r * 0.14, r * 0.08);
}

function frog(c: C, r: number) {
  const line = '#14532D';
  c.fillStyle = '#84CC16';
  c.strokeStyle = line;
  c.lineWidth = r * 0.07;
  for (const s of [-1, 1]) {
    c.beginPath();
    c.arc(s * r * 0.48, -r * 0.5, r * 0.34, 0, TAU);
    c.fill();
    c.stroke();
  }
  c.beginPath();
  c.ellipse(0, 0, r, r * 0.62, 0, 0, TAU);
  c.fill();
  c.stroke();
  for (const s of [-1, 1]) {
    c.fillStyle = '#FFFFFF';
    dot(c, s * r * 0.48, -r * 0.5, r * 0.21);
    c.fillStyle = '#1F1B16';
    dot(c, s * r * 0.48, -r * 0.47, r * 0.11);
    c.fillStyle = 'rgba(244, 114, 182, 0.7)';
    dot(c, s * r * 0.6, r * 0.1, r * 0.13);
  }
  c.strokeStyle = line;
  c.beginPath();
  c.arc(0, -r * 0.05, r * 0.38, 0.15 * Math.PI, 0.85 * Math.PI);
  c.stroke();
}

function strawberry(c: C, r: number) {
  c.fillStyle = '#EF4444';
  c.beginPath();
  c.moveTo(0, r);
  c.bezierCurveTo(-r * 1.1, r * 0.3, -r * 0.9, -r * 0.75, 0, -r * 0.6);
  c.bezierCurveTo(r * 0.9, -r * 0.75, r * 1.1, r * 0.3, 0, r);
  c.fill();
  c.fillStyle = '#FDE68A';
  for (const [x, y] of [[-0.35, -0.15], [0.05, -0.25], [0.4, -0.1], [-0.2, 0.2], [0.22, 0.25], [0, 0.55], [-0.45, 0.15], [0.45, 0.2]])
    dot(c, x * r, y * r, r * 0.055);
  c.fillStyle = '#16A34A';
  for (let i = 0; i < 5; i++) {
    c.save();
    c.translate(0, -r * 0.6);
    c.rotate(-Math.PI / 2 + ((i - 2) / 4) * 1.6);
    c.beginPath();
    c.ellipse(r * 0.28, 0, r * 0.3, r * 0.1, 0, 0, TAU);
    c.fill();
    c.restore();
  }
}

/** Motif scale: small enough that a whole motif shows in the thin border between photos. */
const motif = (w: number) => unit(w) * 0.55;

// ---------- the repeats ----------

const marble = (base: string, vein: string, soft: string): Paint => (c, w, h) => {
  const [b, v, s] = [hex(base), hex(vein), hex(soft)];
  // two-tone swirl bands with a thin dark vein where they meet
  flowField(c, w, h, base, (t) => {
    const a = Math.abs(t);
    if (a < 0.1) return mix(v, t > 0 ? s : b, a / 0.1);
    return t > 0 ? mix(s, b, Math.max(0, (a - 0.6) / 0.4) * 0.5) : b;
  }, 2.4);
};

const liquid: Paint = (c, w, h) =>
  flowField(c, w, h, '#C084FC', (t, q) => {
    const band = (t * 0.5 + 0.5 + q * 0.08) * 1.4;
    return hsl(((band % 1) + 1) % 1, 0.85, 0.62);
  }, 2.2);

const cowPrint: Paint = (c, w, h) => {
  fill(c, '#FFFFFF', w, h);
  const u = motif(w);
  c.fillStyle = '#111111';
  scatter(c, w, h, u * 0.34, 41, (_, rnd) => {
    c.rotate(rnd() * TAU);
    blob(c, u * (0.07 + rnd() * 0.06), rnd);
    c.fill();
  }, 0.6);
};

const groovy: Paint = (c, w, h) => {
  fill(c, '#FFF1DC', w, h);
  const u = motif(w);
  const colors: Array<[string, string]> = [['#F97316', '#FDE68A'], ['#EC4899', '#FED7AA'], ['#EAB308', '#C2410C'], ['#B45309', '#FBCFE8'], ['#FB7185', '#FFF7ED']];
  scatter(c, w, h, u * 0.22, 70, (i, rnd) => {
    const [petal, center] = colors[i % colors.length];
    roundFlower(c, u * (0.085 + rnd() * 0.05), 6 + (i % 3), petal, center);
  }, 0.5);
};

const smileyDaisies: Paint = (c, w, h) => {
  fill(c, '#FEF3C7', w, h);
  const u = motif(w);
  const centers = ['#FDE047', '#FB923C', '#F9A8D4', '#A3E635'];
  scatter(c, w, h, u * 0.2, 12, (i, rnd) => {
    c.rotate((rnd() - 0.5) * 0.6);
    if (i % 3 === 2) {
      c.fillStyle = '#FB923C';
      for (let k = 0; k < 4; k++) dot(c, Math.cos((k * TAU) / 4) * u * 0.02, Math.sin((k * TAU) / 4) * u * 0.02, u * 0.017);
      return;
    }
    daisy(c, u * (0.05 + rnd() * 0.02), centers[i % centers.length], i % 2 === 0);
  }, 0.45);
};

const pixelLove: Paint = (c, w, h) => {
  fill(c, '#6D28D9', w, h);
  const u = motif(w);
  const pal = ['#F472B6', '#FDE047', '#22D3EE', '#FB7185', '#A3E635'];
  c.fillStyle = 'rgba(255, 255, 255, 0.08)';
  const g = u * 0.02;
  for (let y = 0; y < h; y += g * 2) for (let x = (y / (g * 2)) % 2 ? g : 0; x < w; x += g * 2) c.fillRect(x, y, g, g);
  scatter(c, w, h, u * 0.2, 9, (i) => pixelArt(c, PIXEL_HEART, u * 0.012, { K: '#1F1B16', H: pal[i % pal.length], W: '#FFFFFF' }), 0.3);
};

const checkerHearts = (base: string, square: string, mark: string): Paint => (c, w, h) => {
  const u = motif(w);
  const s = u * 0.085;
  fill(c, base, w, h);
  for (let y = 0, r = 0; y < h; y += s, r++)
    for (let x = 0, k = 0; x < w; x += s, k++) {
      if ((r + k) % 2) {
        c.fillStyle = square;
        c.fillRect(x, y, s + 0.5, s + 0.5);
      } else if ((r + k) % 4 === 0) {
        c.fillStyle = mark;
        heart(c, x + s / 2, y + s * 0.22, s * 0.5);
      }
    }
};

const checkerStars: Paint = (c, w, h) => {
  const u = motif(w);
  const s = u * 0.075;
  fill(c, '#FFFFFF', w, h);
  c.fillStyle = '#3B82F6';
  for (let y = 0, r = 0; y < h; y += s, r++) for (let x = (r % 2) * s; x < w; x += s * 2) c.fillRect(x, y, s + 0.5, s + 0.5);
  scatter(c, w, h, u * 0.42, 5, (i, rnd) => {
    c.rotate((rnd() - 0.5) * 0.8);
    c.lineJoin = 'round';
    c.strokeStyle = '#1E3A8A';
    c.lineWidth = u * 0.008;
    c.fillStyle = i % 3 === 0 ? '#F9A8D4' : '#FDE047';
    star(c, 0, 0, u * 0.045);
    c.fill();
    c.stroke();
  }, 0.7);
};

const ginghamBows: Paint = (c, w, h) => {
  const u = motif(w);
  const s = u * 0.06;
  fill(c, '#FFF1F5', w, h);
  c.fillStyle = 'rgba(244, 114, 182, 0.28)';
  for (let x = 0; x < w; x += s * 2) c.fillRect(x, 0, s, h);
  for (let y = 0; y < h; y += s * 2) c.fillRect(0, y, w, s);
  scatter(c, w, h, u * 0.26, 3, (i, rnd) => {
    c.rotate((rnd() - 0.5) * 0.5);
    bow(c, 0, 0, u * 0.05, i % 2 ? '#EC4899' : '#F472B6', '#BE185D');
  }, 0.3);
};

const blueBows: Paint = (c, w, h) => {
  fill(c, '#F8FBFF', w, h);
  const u = motif(w);
  scatter(c, w, h, u * 0.17, 8, (_, rnd) => {
    c.rotate((rnd() - 0.5) * 0.7);
    bow(c, 0, 0, u * 0.038, '#93C5FD', '#3B82F6');
    c.strokeStyle = '#60A5FA';
    c.lineWidth = u * 0.006;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(-u * 0.006, u * 0.01);
    c.quadraticCurveTo(-u * 0.03, u * 0.05, -u * 0.02, u * 0.075);
    c.moveTo(u * 0.006, u * 0.01);
    c.quadraticCurveTo(u * 0.03, u * 0.05, u * 0.022, u * 0.075);
    c.stroke();
  }, 0.35);
};

const tinyHearts: Paint = (c, w, h) => {
  fill(c, '#FFF5F7', w, h);
  const u = motif(w);
  const rnd = seeded(33);
  const pal = ['#FDA4AF', '#F9A8D4', '#FB7185', '#FECDD3'];
  for (let i = 0; i < (w * h) / (u * u * 0.0032); i++) {
    c.save();
    c.translate(rnd() * w, rnd() * h);
    c.rotate((rnd() - 0.5) * 0.9);
    c.fillStyle = pal[i % pal.length];
    heart(c, 0, 0, u * (0.012 + rnd() * 0.022));
    c.restore();
  }
};

const cats: Paint = (c, w, h) => {
  fill(c, '#FBCFE8', w, h);
  const u = motif(w);
  scatter(c, w, h, u * 0.2, 21, (i, rnd) => {
    c.rotate((rnd() - 0.5) * 0.5);
    if (i % 2) catFace(c, u * 0.05, '#1F1B16', '#FFFFFF', '#1F1B16');
    else catFace(c, u * 0.05, '#FFFFFF', '#1F1B16', '#1F1B16');
  }, 0.3);
};

const bunnies: Paint = (c, w, h) => {
  fill(c, '#EC4899', w, h);
  const u = motif(w);
  scatter(c, w, h, u * 0.18, 4, (_, rnd) => {
    c.rotate((rnd() - 0.5) * 0.5);
    bunny(c, u * 0.045);
  }, 0.25);
};

const frogs: Paint = (c, w, h) => {
  fill(c, '#D9F99D', w, h);
  const u = motif(w);
  c.fillStyle = 'rgba(101, 163, 13, 0.25)';
  scatter(c, w, h, u * 0.24, 17, (_, rnd) => {
    blob(c, u * 0.05, rnd, 7);
    c.fill();
  }, 0.8);
  scatter(c, w, h, u * 0.22, 6, (_, rnd) => {
    c.rotate((rnd() - 0.5) * 0.6);
    frog(c, u * 0.055);
  }, 0.3);
};

const wavyStripes: Paint = (c, w, h) => {
  const u = motif(w);
  const pal = ['#FBCFE8', '#FED7AA', '#FEF08A', '#BBF7D0', '#BFDBFE', '#DDD6FE'];
  const bw = u * 0.07;
  const amp = u * 0.018;
  const f = TAU / (u * 0.3);
  for (let k = -1, x0 = -bw; x0 < w + bw; x0 += bw, k++) {
    c.fillStyle = pal[(k + pal.length) % pal.length];
    c.beginPath();
    c.moveTo(x0, 0);
    for (let y = 0; y <= h; y += 8) c.lineTo(x0 + Math.sin(y * f) * amp, y);
    for (let y = h; y >= 0; y -= 8) c.lineTo(x0 + bw + 1 + Math.sin(y * f) * amp, y);
    c.closePath();
    c.fill();
  }
};

const galaxy: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0B1033');
  g.addColorStop(0.5, '#2E1065');
  g.addColorStop(1, '#0B1033');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const u = motif(w);
  const rnd = seeded(91);
  for (let i = 0; i < Math.max(4, h / (u * 0.35)); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = u * (0.2 + rnd() * 0.25);
    const n = c.createRadialGradient(x, y, 0, x, y, r);
    n.addColorStop(0, i % 2 ? 'rgba(236, 72, 153, 0.45)' : 'rgba(56, 189, 248, 0.4)');
    n.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = n;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.fillStyle = '#FFFFFF';
  for (let i = 0; i < (w * h) / 2500; i++) dot(c, rnd() * w, rnd() * h, rnd() * 1.6 + 0.3);
  for (let i = 0; i < h / (u * 0.18); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = u * (0.012 + rnd() * 0.02);
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x, y, x + r, y);
    c.quadraticCurveTo(x, y, x, y + r);
    c.quadraticCurveTo(x, y, x - r, y);
    c.quadraticCurveTo(x, y, x, y - r);
    c.fill();
  }
};

const strawberries: Paint = (c, w, h) => {
  fill(c, '#FFF7ED', w, h);
  const u = motif(w);
  scatter(c, w, h, u * 0.19, 14, (i, rnd) => {
    c.rotate((rnd() - 0.5) * 0.9);
    if (i % 3 === 1) {
      roundFlower(c, u * 0.03, 5, '#FFFFFF', '#FACC15');
      return;
    }
    strawberry(c, u * 0.045);
  }, 0.4);
};

// ---------- styles ----------

type PatternSpec = { id: string; label: string; paper: string; ink: string; muted: string; edge: string; paint: Paint; photoRadius?: number };

const pattern = ({ paint, edge, photoRadius = 8, ...s }: PatternSpec): StyleDef => ({
  ...s,
  category: 'pola',
  photoRadius,
  background: (c, w, h) => {
    paint(c, w, h);
    captionPanel(c, w, h, s.paper, edge);
  },
  decorate: () => {},
});

export const patternStyles: StyleDef[] = [
  pattern({ id: 'marmer-jeruk', label: 'Marmer Jeruk', paper: '#FFF7ED', ink: '#431407', muted: '#9A3412', edge: '#FDBA74', paint: marble('#FFF7ED', '#EA580C', '#FDBA74') }),
  pattern({ id: 'marmer-pink', label: 'Marmer Pink', paper: '#FFF1F5', ink: '#4A1020', muted: '#9D174D', edge: '#F9A8D4', paint: marble('#FFF1F5', '#DB2777', '#F9A8D4') }),
  pattern({ id: 'cairan-pelangi', label: 'Cairan Pelangi', paper: '#FFFFFF', ink: '#2E1065', muted: '#6D28D9', edge: '#C084FC', paint: liquid }),
  pattern({ id: 'sapi', label: 'Motif Sapi', paper: '#FFFFFF', ink: '#111111', muted: '#555555', edge: '#111111', paint: cowPrint, photoRadius: 4 }),
  pattern({ id: 'groovy-70', label: 'Groovy 70-an', paper: '#FFF1DC', ink: '#431407', muted: '#9A3412', edge: '#F97316', paint: groovy }),
  pattern({ id: 'daisy-senyum', label: 'Daisy Senyum', paper: '#FFFFFF', ink: '#3B2A14', muted: '#92400E', edge: '#FDE047', paint: smileyDaisies }),
  pattern({ id: 'pixel-love', label: 'Pixel Love', paper: '#FFFFFF', ink: '#2E1065', muted: '#6D28D9', edge: '#1F1B16', paint: pixelLove, photoRadius: 0 }),
  pattern({ id: 'kotak-hati', label: 'Kotak Hati', paper: '#FFFFFF', ink: '#450A0A', muted: '#B91C1C', edge: '#DC2626', paint: checkerHearts('#FFFFFF', '#DC2626', '#DC2626'), photoRadius: 0 }),
  pattern({ id: 'kotak-bintang', label: 'Kotak Bintang', paper: '#FFFFFF', ink: '#172554', muted: '#1D4ED8', edge: '#3B82F6', paint: checkerStars, photoRadius: 0 }),
  pattern({ id: 'gingham-pink', label: 'Gingham Pita', paper: '#FFFFFF', ink: '#4A1020', muted: '#9D174D', edge: '#F472B6', paint: ginghamBows }),
  pattern({ id: 'pita-biru', label: 'Pita Biru', paper: '#FFFFFF', ink: '#172554', muted: '#1D4ED8', edge: '#93C5FD', paint: blueBows }),
  pattern({ id: 'hearts-rose', label: 'Hujan Hati', paper: '#FFFFFF', ink: '#4A1020', muted: '#9F1239', edge: '#FDA4AF', paint: tinyHearts }),
  pattern({ id: 'kucing', label: 'Kucing Lucu', paper: '#FFFFFF', ink: '#1F1B16', muted: '#9D174D', edge: '#1F1B16', paint: cats }),
  pattern({ id: 'kelinci', label: 'Kelinci', paper: '#FFFFFF', ink: '#4A1020', muted: '#9D174D', edge: '#EC4899', paint: bunnies }),
  pattern({ id: 'kodok', label: 'Kodok', paper: '#FFFFFF', ink: '#14301F', muted: '#166534', edge: '#65A30D', paint: frogs }),
  pattern({ id: 'ombak-pastel', label: 'Ombak Pastel', paper: '#FFFFFF', ink: '#2E1A4F', muted: '#6D28D9', edge: '#C4B5FD', paint: wavyStripes }),
  pattern({ id: 'galaksi', label: 'Galaksi', paper: '#1E1B4B', ink: '#FFFFFF', muted: '#F9A8D4', edge: '#A78BFA', paint: galaxy }),
  pattern({ id: 'stroberi', label: 'Stroberi', paper: '#FFFFFF', ink: '#450A0A', muted: '#B91C1C', edge: '#F87171', paint: strawberries }),
];
