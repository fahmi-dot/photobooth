/**
 * Idea frames: each one is a single concept (a crime scene, a ransom note, a departure board, a stamp
 * album...) told with the background, the photo shape, one or two things crossing the photos and a
 * title in its own lettering. Ornaments stay few and never stack on each other.
 */
import type { StyleDef } from './styles';
import { TAU, dot, fill, heart, seeded, star, unit, type Paint } from './paint';
import { artStyle } from './stickerFrames';

type C = CanvasRenderingContext2D;

const speckle = (c: C, w: number, h: number, seed: number, dark: string, light: string, density = 700) => {
  const rnd = seeded(seed);
  for (let i = 0; i < (w * h) / density; i++) {
    c.fillStyle = rnd() > 0.5 ? dark : light;
    dot(c, rnd() * w, rnd() * h, rnd() * 1.4 + 0.3);
  }
};

const vignette = (c: C, w: number, h: number, strength: number) => {
  const g = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0, 0, 0, 0)');
  g.addColorStop(1, `rgba(0, 0, 0, ${strength})`);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};

// ---------- TKP: caution tape + evidence markers ----------

const concrete: Paint = (c, w, h) => {
  fill(c, '#3B3B3F', w, h);
  speckle(c, w, h, 4, 'rgba(0, 0, 0, 0.35)', 'rgba(255, 255, 255, 0.1)', 300);
  const u = unit(w);
  c.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  c.lineWidth = Math.max(1, u * 0.002);
  const rnd = seeded(9);
  for (let k = 0; k < 6; k++) {
    let x = rnd() * w;
    let y = rnd() * h;
    c.beginPath();
    c.moveTo(x, y);
    for (let i = 0; i < 8; i++) c.lineTo((x += (rnd() - 0.5) * u * 0.12), (y += rnd() * u * 0.08));
    c.stroke();
  }
  vignette(c, w, h, 0.45);
};

/** Caution tape laid across the whole strip, over the photos. bands: [height fraction, degrees]. */
const cautionTape =
  (texts: string[], bands: Array<[number, number]>): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const bh = u * 0.075;
    const len = Math.hypot(w, h) * 1.3;
    bands.forEach(([fy, deg], i) => {
      c.save();
      c.translate(w / 2, fy * h);
      c.rotate((deg * Math.PI) / 180);
      c.shadowColor = 'rgba(0, 0, 0, 0.45)';
      c.shadowBlur = u * 0.02;
      c.shadowOffsetY = u * 0.01;
      c.fillStyle = '#FACC15';
      c.fillRect(-len / 2, -bh / 2, len, bh);
      c.shadowColor = 'transparent';
      c.fillStyle = '#111111';
      c.fillRect(-len / 2, -bh / 2, len, bh * 0.1);
      c.fillRect(-len / 2, bh / 2 - bh * 0.1, len, bh * 0.1);
      c.font = `${Math.round(bh * 0.5)}px "Bungee", "Anton", sans-serif`;
      c.textBaseline = 'middle';
      const text = texts[i % texts.length];
      const tw = c.measureText(text)?.width || bh * text.length * 0.6;
      for (let x = -len / 2; x < len / 2; x += tw) c.fillText(text, x, bh * 0.03);
      c.restore();
    });
  };

/** Yellow folded evidence tent with a number. */
function evidenceMarker(c: C, x: number, y: number, s: number, n: number) {
  c.save();
  c.translate(x, y);
  c.shadowColor = 'rgba(0, 0, 0, 0.45)';
  c.shadowBlur = s * 0.25;
  c.shadowOffsetY = s * 0.1;
  c.fillStyle = '#EAB308';
  c.beginPath();
  c.moveTo(-s * 0.5, s * 0.45);
  c.lineTo(-s * 0.32, -s * 0.45);
  c.lineTo(s * 0.32, -s * 0.45);
  c.lineTo(s * 0.5, s * 0.45);
  c.closePath();
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#FDE047';
  c.beginPath();
  c.moveTo(-s * 0.42, s * 0.38);
  c.lineTo(-s * 0.28, -s * 0.38);
  c.lineTo(s * 0.28, -s * 0.38);
  c.lineTo(s * 0.42, s * 0.38);
  c.closePath();
  c.fill();
  c.fillStyle = '#111111';
  c.font = `${Math.round(s * 0.55)}px "Anton", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(n), 0, s * 0.04);
  c.restore();
}

const tkpOverlay: Paint = (c, w, h) => {
  cautionTape(['GARIS POLISI  ✕  DILARANG BAPER  ✕  ', 'AREA RAWAN KANGEN  ✕  JAGA JARAK HATI  ✕  '], [
    [0.31, -8],
    [0.6, 6],
  ])(c, w, h);
  const u = unit(w);
  evidenceMarker(c, w * 0.86, h * 0.45, u * 0.13, 1);
};

// ---------- Surat Kaleng: newsprint ----------

const newsprint: Paint = (c, w, h) => {
  fill(c, '#E9E4D8', w, h);
  const u = unit(w);
  const rnd = seeded(21);
  const col = u * 0.3;
  c.fillStyle = 'rgba(40, 40, 40, 0.16)';
  for (let x = u * 0.03; x < w; x += col + u * 0.03)
    for (let y = u * 0.03; y < h; y += u * 0.022) c.fillRect(x, y, col * (0.65 + rnd() * 0.35), u * 0.008);
  speckle(c, w, h, 22, 'rgba(0, 0, 0, 0.12)', 'rgba(255, 255, 255, 0.3)', 900);
};

// ---------- Papan Jadwal: departure board ----------

const board: Paint = (c, w, h) => {
  fill(c, '#121212', w, h);
  const u = unit(w);
  c.fillStyle = 'rgba(255, 255, 255, 0.03)';
  for (let y = 0; y < h; y += u * 0.05) c.fillRect(0, y, w, u * 0.025);
};

// ---------- Neon Malam: brick wall ----------

const brick: Paint = (c, w, h) => {
  fill(c, '#2A1F2D', w, h);
  const u = unit(w);
  const bw = u * 0.16;
  const bh = u * 0.07;
  const rnd = seeded(5);
  for (let r = 0, y = 0; y < h; r++, y += bh)
    for (let x = r % 2 ? -bw / 2 : 0; x < w; x += bw) {
      c.fillStyle = `hsl(${330 + rnd() * 20}, 18%, ${16 + rnd() * 6}%)`;
      c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
    }
  vignette(c, w, h, 0.65);
};

function neonPath(c: C, color: string, width: number, draw: () => void) {
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.shadowColor = color;
  c.strokeStyle = color;
  for (const blur of [width * 6, width * 3]) {
    c.shadowBlur = blur;
    c.lineWidth = width;
    draw();
    c.stroke();
  }
  c.shadowColor = 'transparent';
  c.strokeStyle = '#FFFFFF';
  c.lineWidth = width * 0.35;
  draw();
  c.stroke();
  c.restore();
}

const neonOverlay: Paint = (c, w) => {
  const u = unit(w);
  const s = u * 0.15;
  const x = w - u * 0.12;
  const y = u * 0.1;
  neonPath(c, '#22D3EE', u * 0.008, () => {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s * 0.6, y - s * 0.1, x - s * 0.2, y - s * 0.55, x, y - s * 0.15);
    c.bezierCurveTo(x + s * 0.2, y - s * 0.55, x + s * 0.6, y - s * 0.1, x, y + s * 0.35);
  });
};

// ---------- Papan Kapur: chalkboard ----------

const CHALKBOARD = '#2E4A3B';

const chalkboard: Paint = (c, w, h) => {
  const u = unit(w);
  fill(c, '#7A4E2D', w, h);
  const m = u * 0.03;
  c.fillStyle = CHALKBOARD;
  c.fillRect(m, m, w - m * 2, h - m * 2);
  const rnd = seeded(17);
  for (let i = 0; i < 9; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const g = c.createRadialGradient(x, y, 0, x, y, u * (0.2 + rnd() * 0.3));
    g.addColorStop(0, 'rgba(255, 255, 255, 0.06)');
    g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = g;
    c.fillRect(m, m, w - m * 2, h - m * 2);
  }
  c.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  c.lineWidth = Math.max(2, u * 0.004);
  c.strokeRect(m, m, w - m * 2, h - m * 2);
};

/** A rough chalk stroke: the path stroked a few times with jitter. */
function chalkStroke(c: C, width: number, draw: (j: () => number) => void) {
  const rnd = seeded(Math.round(width * 100));
  c.save();
  c.strokeStyle = 'rgba(245, 245, 240, 0.55)';
  c.lineWidth = width;
  c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    draw(() => (rnd() - 0.5) * width * 0.8);
    c.stroke();
  }
  c.restore();
}

const chalkOverlay: Paint = (c, w, h) => {
  const u = unit(w);
  // "A+" circled at the corner of the last photo
  const x = w - u * 0.15;
  const y = h * 0.72;
  chalkStroke(c, u * 0.007, (j) => {
    c.beginPath();
    c.ellipse(x + j(), y + j(), u * 0.09, u * 0.07, -0.2, 0.3, TAU + 0.1);
  });
  c.save();
  c.font = `${Math.round(u * 0.06)}px "Rock Salt", cursive`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = 'rgba(245, 245, 240, 0.85)';
  c.fillText('A+', x, y + u * 0.008);
  c.restore();
  // a star by the first photo
  chalkStroke(c, u * 0.006, (j) => {
    c.beginPath();
    star(c, u * 0.1 + j(), u * 0.12 + j(), u * 0.045, 5, 0.45, false);
  });
};

// ---------- Album Perangko: black stock book ----------

const stockBook: Paint = (c, w, h) => {
  fill(c, '#1A1D22', w, h);
  const u = unit(w);
  speckle(c, w, h, 31, 'rgba(0, 0, 0, 0.4)', 'rgba(255, 255, 255, 0.05)', 600);
  // glassine pockets
  for (let y = u * 0.2; y < h; y += u * 0.36) {
    c.fillStyle = 'rgba(255, 255, 255, 0.07)';
    c.fillRect(0, y, w, u * 0.16);
    c.fillStyle = 'rgba(255, 255, 255, 0.12)';
    c.fillRect(0, y, w, Math.max(1, u * 0.003));
  }
};

/** A round postmark with words around the ring and wavy cancel lines to its right. */
function postmark(c: C, x: number, y: number, r: number, top: string, bottom: string, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.strokeStyle = 'rgba(25, 25, 35, 0.72)';
  c.fillStyle = 'rgba(25, 25, 35, 0.72)';
  c.lineWidth = Math.max(1.5, r * 0.05);
  c.beginPath();
  c.arc(0, 0, r, 0, TAU);
  c.stroke();
  c.beginPath();
  c.arc(0, 0, r * 0.62, 0, TAU);
  c.stroke();
  c.font = `${Math.round(r * 0.24)}px "Special Elite", monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  // letters spaced along the ring, top word upright on top, bottom word upright underneath
  const around = (text: string, dir: 1 | -1) => {
    const step = 0.3;
    [...text].forEach((ch, i) => {
      c.save();
      c.rotate(dir * (i - (text.length - 1) / 2) * step);
      c.translate(0, -dir * r * 0.81);
      c.fillText(ch, 0, 0);
      c.restore();
    });
  };
  around(top, 1);
  around(bottom, -1);
  c.font = `${Math.round(r * 0.3)}px "Special Elite", monospace`;
  c.fillText('2026', 0, 0);
  for (let k = 0; k < 5; k++) {
    c.beginPath();
    const yy = -r * 0.6 + k * r * 0.3;
    for (let t = 0; t <= 1; t += 0.02) {
      const xx = r * 1.15 + t * r * 2.8;
      const wave = yy + Math.sin(t * TAU * 2.2) * r * 0.08;
      if (t) c.lineTo(xx, wave);
      else c.moveTo(xx, wave);
    }
    c.stroke();
  }
  c.restore();
}

const postmarkOverlay: Paint = (c, w, h) => {
  const u = unit(w);
  postmark(c, w * 0.62, u * 0.17, u * 0.1, 'JAKARTA', 'POS RINDU', -0.2);
  postmark(c, w * 0.18, h * 0.66, u * 0.1, 'BANDUNG', 'KILAT', 0.15);
};

// ---------- Pameran: museum wall + velvet rope ----------

const museumWall: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#16423F');
  g.addColorStop(1, '#0D2B29');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  vignette(c, w, h, 0.4);
};

function stanchion(c: C, x: number, top: number, bottom: number, u: number) {
  const g = c.createLinearGradient(x - u * 0.012, 0, x + u * 0.012, 0);
  g.addColorStop(0, '#8A6A1F');
  g.addColorStop(0.5, '#F3D27A');
  g.addColorStop(1, '#8A6A1F');
  c.fillStyle = g;
  c.fillRect(x - u * 0.011, top, u * 0.022, bottom - top);
  c.beginPath();
  c.arc(x, top, u * 0.022, 0, TAU);
  c.fill();
  c.beginPath();
  c.ellipse(x, bottom, u * 0.05, u * 0.014, 0, 0, TAU);
  c.fill();
}

const ropeOverlay =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const bottom = h - footer * u * 0.35;
    const top = bottom - u * 0.36;
    const x0 = u * 0.06;
    const x1 = w - u * 0.06;
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.5)';
    c.shadowBlur = u * 0.02;
    c.shadowOffsetY = u * 0.012;
    c.strokeStyle = '#8B1E2D';
    c.lineWidth = u * 0.026;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x0, top + u * 0.01);
    c.quadraticCurveTo(w / 2, top + u * 0.2, x1, top + u * 0.01);
    c.stroke();
    c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    c.lineWidth = u * 0.007;
    c.beginPath();
    c.moveTo(x0, top + u * 0.004);
    c.quadraticCurveTo(w / 2, top + u * 0.19, x1, top + u * 0.004);
    c.stroke();
    c.restore();
    stanchion(c, x0, top, bottom, u);
    stanchion(c, x1, top, bottom, u);
  };

// ---------- Letterpress: cotton card ----------

const cottonCard: Paint = (c, w, h) => {
  fill(c, '#F6F1E8', w, h);
  speckle(c, w, h, 41, 'rgba(120, 100, 70, 0.08)', 'rgba(255, 255, 255, 0.6)', 400);
  const u = unit(w);
  const m = u * 0.018;
  const rule = (d: number, color: string) => {
    c.strokeStyle = color;
    c.lineWidth = Math.max(1.5, u * 0.003);
    c.strokeRect(m + d, m + d, w - (m + d) * 2, h - (m + d) * 2);
  };
  rule(1.5, 'rgba(255, 255, 255, 0.9)');
  rule(0, 'rgba(120, 95, 60, 0.28)');
};

// ---------- Diary: dot grid + doodles ----------

const dotGrid: Paint = (c, w, h) => {
  fill(c, '#FFFCF7', w, h);
  const u = unit(w);
  c.fillStyle = 'rgba(244, 114, 182, 0.35)';
  for (let y = u * 0.02; y < h; y += u * 0.04) for (let x = u * 0.02; x < w; x += u * 0.04) dot(c, x, y, Math.max(1, u * 0.0028));
};

const doodles: Paint = (c, w, h) => {
  const u = unit(w);
  c.save();
  c.strokeStyle = '#DB2777';
  c.lineWidth = Math.max(2, u * 0.005);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  // two little outline hearts by the first photo
  for (const [x, y, s] of [
    [w - u * 0.1, u * 0.08, u * 0.07],
    [w - u * 0.18, u * 0.04, u * 0.04],
  ]) {
    c.beginPath();
    heart(c, x, y, s, false);
    c.stroke();
  }
  // a loopy arrow pointing at the last photo
  const x = u * 0.07;
  const y = h * 0.62;
  c.beginPath();
  c.moveTo(x, y);
  c.bezierCurveTo(x + u * 0.08, y - u * 0.08, x + u * 0.14, y + u * 0.02, x + u * 0.06, y + u * 0.03);
  c.bezierCurveTo(x - u * 0.01, y + u * 0.04, x + u * 0.04, y + u * 0.12, x + u * 0.13, y + u * 0.12);
  c.stroke();
  c.beginPath();
  c.moveTo(x + u * 0.1, y + u * 0.09);
  c.lineTo(x + u * 0.135, y + u * 0.12);
  c.lineTo(x + u * 0.1, y + u * 0.145);
  c.stroke();
  c.restore();
};

// ---------- Papan Kata: word-game board ----------

const gameBoard: Paint = (c, w, h) => {
  fill(c, '#D8C59B', w, h);
  const u = unit(w);
  const s = u * 0.07;
  const rnd = seeded(61);
  const specials = ['#F9A8D4', '#93C5FD', '#FCA5A5', '#A5F3FC'];
  for (let y = 0; y < h; y += s)
    for (let x = 0; x < w; x += s) {
      const r = rnd();
      c.fillStyle = r < 0.06 ? specials[Math.floor(rnd() * specials.length)] : '#F6EEDB';
      c.fillRect(x + 2, y + 2, s - 4, s - 4);
    }
};

// ---------- Cap Bibir: kiss marks ----------

const blush: Paint = (c, w, h) => {
  fill(c, '#FBE3EC', w, h);
  const u = unit(w);
  c.save();
  c.font = `${Math.round(u * 0.035)}px "Pinyon Script", cursive`;
  c.fillStyle = 'rgba(190, 18, 60, 0.12)';
  c.textAlign = 'center';
  for (let r = 0, y = u * 0.05; y < h; r++, y += u * 0.075)
    for (let x = r % 2 ? u * 0.08 : u * 0.2; x < w; x += u * 0.24) c.fillText('xoxo', x, y);
  c.restore();
};

/** A lipstick kiss: two lip lobes with crease lines. */
function kiss(c: C, x: number, y: number, s: number, rot: number, color: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.globalAlpha = 0.88;
  c.fillStyle = color;
  // upper lip with a cupid's bow
  c.beginPath();
  c.moveTo(-s, 0);
  c.bezierCurveTo(-s * 0.7, -s * 0.55, -s * 0.25, -s * 0.6, 0, -s * 0.28);
  c.bezierCurveTo(s * 0.25, -s * 0.6, s * 0.7, -s * 0.55, s, 0);
  c.bezierCurveTo(s * 0.5, -s * 0.05, -s * 0.5, -s * 0.05, -s, 0);
  c.fill();
  // lower lip
  c.beginPath();
  c.moveTo(-s, s * 0.04);
  c.bezierCurveTo(-s * 0.5, s * 0.1, s * 0.5, s * 0.1, s, s * 0.04);
  c.bezierCurveTo(s * 0.6, s * 0.75, -s * 0.6, s * 0.75, -s, s * 0.04);
  c.fill();
  c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  c.lineWidth = Math.max(1, s * 0.03);
  const rnd = seeded(Math.round(s));
  for (let i = 0; i < 9; i++) {
    const px = (rnd() - 0.5) * s * 1.4;
    c.beginPath();
    c.moveTo(px, -s * 0.2);
    c.lineTo(px + (rnd() - 0.5) * s * 0.1, -s * 0.05);
    c.moveTo(px, s * 0.15);
    c.lineTo(px + (rnd() - 0.5) * s * 0.1, s * 0.4);
    c.stroke();
  }
  c.restore();
}

const kissOverlay: Paint = (c, w, h) => {
  const u = unit(w);
  kiss(c, w - u * 0.13, u * 0.12, u * 0.08, -0.35, '#BE123C');
  kiss(c, u * 0.12, h * 0.52, u * 0.065, 0.4, '#E11D48');
};

// ---------- Sweater Natal: knit ----------

const KNIT_RED = '#A3161F';

const sweater: Paint = (c, w, h) => {
  fill(c, KNIT_RED, w, h);
  const u = unit(w);
  const s = u * 0.022;
  const band = (y0: number, rows: number, pick: (col: number, row: number) => string | null) => {
    for (let r = 0; r < rows; r++)
      for (let k = 0, x = 0; x < w; k++, x += s) {
        const color = pick(k, r);
        if (!color) continue;
        c.fillStyle = color;
        for (const side of [-1, 1]) {
          c.beginPath();
          c.ellipse(x + s / 2 + side * s * 0.22, y0 + r * s + s / 2, s * 0.26, s * 0.5, side * 0.5, 0, TAU);
          c.fill();
        }
      }
  };
  // base stitches, then Fair Isle bands every so often
  band(0, Math.ceil(h / s), () => 'rgba(0, 0, 0, 0.14)');
  // Fair Isle bands stay out of the caption and title at the bottom
  for (let y = s * 2; y + s * 13 < h - u * 0.5; y += s * 22) {
    band(y, 1, () => '#F8FAFC');
    band(y + s * 2, 5, (k, r) => (Math.abs((k % 8) - 4) <= r ? '#166534' : null));
    band(y + s * 8, 1, () => '#F8FAFC');
    band(y + s * 10, 3, (k, r) => ((k + r) % 4 === 0 || (k - r + 8) % 4 === 0 ? '#F8FAFC' : null));
  }
};

// ---------- Jendela Lebaran: emerald + gold lattice ----------

const emerald: Paint = (c, w, h) => {
  fill(c, '#0B3B2E', w, h);
  const u = unit(w);
  const s = u * 0.12;
  c.strokeStyle = 'rgba(212, 175, 55, 0.22)';
  c.lineWidth = Math.max(1, u * 0.002);
  for (let y = 0; y < h + s; y += s)
    for (let x = (Math.round(y / s) % 2) * (s / 2); x < w + s; x += s) {
      c.beginPath();
      star(c, x, y, s * 0.42, 8, 0.72, false);
      c.stroke();
    }
  vignette(c, w, h, 0.35);
};

const crescent: Paint = (c, w) => {
  const u = unit(w);
  const x = u * 0.085;
  const y = u * 0.085;
  const r = u * 0.05;
  c.save();
  c.shadowColor = 'rgba(253, 224, 71, 0.6)';
  c.shadowBlur = u * 0.03;
  c.fillStyle = '#E9C46A';
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.arc(x + r * 0.45, y - r * 0.2, r * 0.85, 0, TAU, true);
  c.fill('evenodd');
  c.beginPath();
  star(c, x + r * 1.1, y + r * 0.2, r * 0.32);
  c.fill();
  c.restore();
};

// ---------- Balon Ultah: confetti streamers ----------

const party: Paint = (c, w, h) => {
  fill(c, '#FDF4FF', w, h);
  const u = unit(w);
  const rnd = seeded(71);
  const colors = ['#F472B6', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA'];
  c.lineWidth = Math.max(2, u * 0.005);
  c.lineCap = 'round';
  for (let i = 0; i < (w * h) / (u * u * 0.012); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    c.strokeStyle = colors[i % colors.length];
    c.beginPath();
    for (let t = 0; t <= 1; t += 0.1) {
      const xx = x + t * u * 0.08;
      const yy = y + Math.sin(t * TAU * 1.5 + i) * u * 0.012;
      if (t) c.lineTo(xx, yy);
      else c.moveTo(xx, yy);
    }
    c.stroke();
  }
};

// ---------- Arcade: CRT screen + HUD ----------

const PIXEL_HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];

function pixelHeart(c: C, x: number, y: number, cell: number, color: string) {
  c.fillStyle = color;
  PIXEL_HEART.forEach((row, r) => [...row].forEach((v, k) => v === 'X' && c.fillRect(x + k * cell, y + r * cell, cell, cell)));
}

const crt: Paint = (c, w, h) => {
  fill(c, '#0B0B1E', w, h);
  const u = unit(w);
  const rnd = seeded(81);
  c.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < (w * h) / 5000; i++) {
    const s = Math.max(2, Math.round(u * (rnd() < 0.85 ? 0.004 : 0.008)));
    c.fillRect(Math.round(rnd() * w), Math.round(rnd() * h), s, s);
  }
};

const arcadeHud: Paint = (c, w, h) => {
  const u = unit(w);
  // scanlines over everything, photos included, like an old screen
  c.fillStyle = 'rgba(0, 0, 0, 0.05)';
  for (let y = 0; y < h; y += Math.max(3, u * 0.006)) c.fillRect(0, y, w, Math.max(1, u * 0.002));
  c.save();
  c.font = `${Math.round(u * 0.026)}px "Press Start 2P", monospace`;
  c.textBaseline = 'top';
  c.shadowColor = 'rgba(0, 0, 0, 0.8)';
  c.shadowOffsetX = c.shadowOffsetY = Math.max(1, u * 0.003);
  c.fillStyle = '#FDE047';
  c.textAlign = 'left';
  c.fillText('1UP 002026', u * 0.045, u * 0.04);
  c.restore();
  const cell = u * 0.007;
  for (let i = 0; i < 3; i++) pixelHeart(c, w - u * 0.045 - (i + 1) * cell * 8.5, u * 0.04, cell, '#F43F5E');
};

// ---------- Grafiti: spray wall ----------

const sprayWall: Paint = (c, w, h) => {
  fill(c, '#B9B6AF', w, h);
  speckle(c, w, h, 91, 'rgba(0, 0, 0, 0.15)', 'rgba(255, 255, 255, 0.2)', 250);
  const u = unit(w);
  const rnd = seeded(92);
  const mist = ['rgba(236, 72, 153, 0.35)', 'rgba(20, 184, 166, 0.35)', 'rgba(250, 204, 21, 0.35)', 'rgba(99, 102, 241, 0.3)'];
  for (let i = 0; i < 10; i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const g = c.createRadialGradient(x, y, 0, x, y, u * (0.15 + rnd() * 0.25));
    g.addColorStop(0, mist[i % mist.length]);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  }
};

const sprayCrown: Paint = (c, w) => {
  const u = unit(w);
  const x = w - u * 0.17;
  const y = u * 0.09;
  const s = u * 0.12;
  c.save();
  c.strokeStyle = '#FACC15';
  c.lineWidth = u * 0.009;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.shadowColor = '#FACC15';
  c.shadowBlur = u * 0.012;
  c.beginPath();
  c.moveTo(x - s / 2, y + s * 0.3);
  c.lineTo(x - s / 2, y - s * 0.2);
  c.lineTo(x - s * 0.25, y + s * 0.05);
  c.lineTo(x, y - s * 0.35);
  c.lineTo(x + s * 0.25, y + s * 0.05);
  c.lineTo(x + s / 2, y - s * 0.2);
  c.lineTo(x + s / 2, y + s * 0.3);
  c.closePath();
  c.stroke();
  c.restore();
};

// ---------- Paket Kardus: cardboard + packing tape ----------

const cardboard: Paint = (c, w, h) => {
  fill(c, '#C49A63', w, h);
  const u = unit(w);
  c.fillStyle = 'rgba(120, 80, 30, 0.08)';
  for (let x = 0; x < w; x += u * 0.022) c.fillRect(x, 0, u * 0.009, h);
  speckle(c, w, h, 101, 'rgba(90, 55, 20, 0.2)', 'rgba(255, 235, 200, 0.2)', 700);
};

const packingTape =
  (bands: Array<[number, number, number]>): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const th = u * 0.1;
    bands.forEach(([fx, fy, deg]) => {
      c.save();
      c.translate(fx * w, fy * h);
      c.rotate((deg * Math.PI) / 180);
      const len = u * 1.1;
      c.fillStyle = 'rgba(176, 124, 58, 0.72)';
      c.fillRect(-len / 2, -th / 2, len, th);
      c.fillStyle = 'rgba(255, 255, 255, 0.18)';
      c.fillRect(-len / 2, -th / 2, len, th * 0.2);
      // torn ends
      c.fillStyle = 'rgba(176, 124, 58, 0.72)';
      for (const side of [-1, 1])
        for (let k = 0; k < 6; k++) c.fillRect(side * len / 2 - (side < 0 ? u * 0.008 : 0), -th / 2 + (k * th) / 6, u * 0.008 * (k % 2), th / 6);
      c.restore();
    });
  };

const fragile: Paint = (c, w, h) => {
  packingTape([
    [0.12, 0.03, -35],
    [0.97, 0.7, -35],
  ])(c, w, h);
  const u = unit(w);
  c.save();
  c.translate(u * 0.2, h * 0.36);
  c.rotate(-0.18);
  c.globalAlpha = 0.85;
  c.strokeStyle = '#DC2626';
  c.fillStyle = '#DC2626';
  c.lineWidth = u * 0.007;
  c.strokeRect(-u * 0.14, -u * 0.05, u * 0.28, u * 0.1);
  c.font = `${Math.round(u * 0.05)}px "Stardos Stencil", "Anton", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText('FRAGILE', 0, u * 0.004);
  c.restore();
};

// ---------- Chat: wallpaper + bubbles ----------

const chatWall: Paint = (c, w, h) => {
  fill(c, '#E7E2F7', w, h);
  const u = unit(w);
  const rnd = seeded(111);
  c.strokeStyle = 'rgba(91, 33, 182, 0.13)';
  c.lineWidth = Math.max(1.5, u * 0.003);
  for (let y = u * 0.04; y < h; y += u * 0.11)
    for (let x = (Math.round(y / (u * 0.11)) % 2) * u * 0.06 + u * 0.04; x < w; x += u * 0.12) {
      const k = Math.floor(rnd() * 3);
      c.beginPath();
      if (k === 0) heart(c, x, y - u * 0.015, u * 0.035, false);
      else if (k === 1) star(c, x, y, u * 0.018, 5, 0.45, false);
      else c.arc(x, y, u * 0.013, 0, TAU);
      c.stroke();
    }
};

function chatBubble(c: C, x: number, y: number, text: string, u: number, mine: boolean) {
  c.save();
  c.font = `600 ${Math.round(u * 0.036)}px "Plus Jakarta Sans", sans-serif`;
  const tw = c.measureText(text)?.width || text.length * u * 0.02;
  const bw = tw + u * 0.15;
  const bh = u * 0.075;
  const left = mine ? x - bw : x;
  c.shadowColor = 'rgba(0, 0, 0, 0.2)';
  c.shadowBlur = u * 0.015;
  c.shadowOffsetY = u * 0.005;
  c.fillStyle = mine ? '#7C3AED' : '#FFFFFF';
  c.beginPath();
  c.roundRect(left, y, bw, bh, bh * 0.45);
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = mine ? '#FFFFFF' : '#1F1B2E';
  c.textBaseline = 'middle';
  c.textAlign = 'left';
  c.fillText(text, left + u * 0.035, y + bh / 2);
  c.font = `${Math.round(u * 0.02)}px "Plus Jakarta Sans", sans-serif`;
  c.fillStyle = mine ? 'rgba(255, 255, 255, 0.75)' : 'rgba(31, 27, 46, 0.5)';
  c.textAlign = 'right';
  c.fillText(mine ? '21.07 ✓✓' : '21.06', left + bw - u * 0.03, y + bh * 0.72);
  c.restore();
}

const chatBubbles: Paint = (c, w, h) => {
  const u = unit(w);
  chatBubble(c, u * 0.035, h * 0.27, 'udah sampe?      ', u, false);
  chatBubble(c, w - u * 0.035, h * 0.55, 'kangen 🥺        ', u, true);
};

// ---------- Road Trip: map + route ----------

const roadMap: Paint = (c, w, h) => {
  fill(c, '#EFE9DA', w, h);
  const u = unit(w);
  const rnd = seeded(121);
  c.fillStyle = '#CFE3B4';
  for (let i = 0; i < 8; i++) {
    c.beginPath();
    c.ellipse(rnd() * w, rnd() * h, u * (0.08 + rnd() * 0.12), u * (0.05 + rnd() * 0.08), rnd() * 3, 0, TAU);
    c.fill();
  }
  c.strokeStyle = '#9CC9E8';
  c.lineWidth = u * 0.03;
  c.beginPath();
  c.moveTo(-u * 0.1, h * 0.15);
  c.bezierCurveTo(w * 0.6, h * 0.3, w * 0.2, h * 0.6, w + u * 0.1, h * 0.85);
  c.stroke();
  c.strokeStyle = '#FFFFFF';
  c.lineWidth = u * 0.012;
  for (let y = u * 0.15; y < h; y += u * 0.28) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(w, y + u * 0.05);
    c.stroke();
  }
  for (let x = u * 0.2; x < w; x += u * 0.35) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x - u * 0.04, h);
    c.stroke();
  }
};

function mapPin(c: C, x: number, y: number, s: number, color: string) {
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = s * 0.3;
  c.shadowOffsetY = s * 0.1;
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y - s, s * 0.6, Math.PI * 0.85, Math.PI * 2.15);
  c.lineTo(x, y);
  c.closePath();
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.arc(x, y - s, s * 0.25, 0, TAU);
  c.fill();
  c.restore();
}

const route: Paint = (c, w, h) => {
  const u = unit(w);
  const pts: Array<[number, number]> = [
    [w * 0.14, u * 0.12],
    [w * 0.9, h * 0.3],
    [w * 0.1, h * 0.55],
    [w * 0.86, h * 0.76],
  ];
  c.save();
  c.strokeStyle = '#E11D48';
  c.lineWidth = u * 0.009;
  c.lineCap = 'round';
  c.setLineDash([u * 0.025, u * 0.02]);
  c.shadowColor = 'rgba(255, 255, 255, 0.9)';
  c.shadowBlur = u * 0.01;
  c.beginPath();
  c.moveTo(...pts[0]);
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    c.bezierCurveTo(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, x1, y1);
  }
  c.stroke();
  c.restore();
  mapPin(c, pts[0][0], pts[0][1], u * 0.05, '#2563EB');
  mapPin(c, pts[3][0], pts[3][1], u * 0.05, '#E11D48');
};

// ---------- Permen: candy stripes + wrapped sweets ----------

const candyStripes: Paint = (c, w, h) => {
  fill(c, '#FFF5FA', w, h);
  const u = unit(w);
  c.fillStyle = '#FBCFE8';
  for (let x = -h; x < w; x += u * 0.12) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x + u * 0.05, 0);
    c.lineTo(x + u * 0.05 + h * 0.4, h);
    c.lineTo(x + h * 0.4, h);
    c.fill();
  }
};

// ---------- Kado: wrapping paper + ribbon ----------

const wrapping: Paint = (c, w, h) => {
  fill(c, '#CDEFE3', w, h);
  const u = unit(w);
  const step = u * 0.09;
  for (let r = 0, y = step / 2; y < h; r++, y += step)
    for (let x = (r % 2) * (step / 2) + step / 4; x < w; x += step) {
      c.fillStyle = r % 2 ? '#FFFFFF' : '#F5C451';
      if (r % 2) dot(c, x, y, u * 0.01);
      else star(c, x, y, u * 0.012);
    }
};

const ribbon: Paint = (c, w, h) => {
  const u = unit(w);
  const x = w - u * 0.16;
  const rw = u * 0.06;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.3)';
  c.shadowBlur = u * 0.015;
  const end = h - u * 0.36;
  c.fillStyle = '#E11D48';
  c.beginPath();
  c.moveTo(x - rw / 2, 0);
  c.lineTo(x + rw / 2, 0);
  c.lineTo(x + rw / 2, end);
  c.lineTo(x, end - rw * 0.5);
  c.lineTo(x - rw / 2, end);
  c.closePath();
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = 'rgba(255, 255, 255, 0.25)';
  c.fillRect(x - rw / 2 + rw * 0.15, 0, rw * 0.15, end - rw * 0.4);
  c.restore();
  // bow on the first photo
  const y = u * 0.08;
  const s = u * 0.09;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.3)';
  c.shadowBlur = u * 0.015;
  c.fillStyle = '#E11D48';
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(x, y);
    c.bezierCurveTo(x + side * s * 1.6, y - s * 1.1, x + side * s * 1.6, y + s * 0.9, x, y);
    c.fill();
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + side * s * 0.7, y + s * 1.3);
    c.lineTo(x + side * s * 0.35, y + s * 1.2);
    c.closePath();
    c.fill();
  }
  c.fillStyle = '#BE123C';
  dot(c, x, y, s * 0.28);
  c.restore();
};

// ---------- Embun: fogged window over city lights ----------

const fogWindow: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2B2A5C');
  g.addColorStop(1, '#6B3F78');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const u = unit(w);
  const rnd = seeded(131);
  const lights = ['255, 196, 120', '255, 140, 180', '150, 200, 255', '255, 240, 180'];
  for (let i = 0; i < (w * h) / (u * u * 0.03); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = u * (0.03 + rnd() * 0.06);
    const b = c.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, `rgba(${lights[i % lights.length]}, 0.55)`);
    b.addColorStop(1, `rgba(${lights[i % lights.length]}, 0)`);
    c.fillStyle = b;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.fillStyle = 'rgba(235, 235, 250, 0.42)';
  c.fillRect(0, 0, w, h);
};

const fogHeart: Paint = (c, w) => {
  const u = unit(w);
  c.save();
  c.globalAlpha = 0.5;
  c.strokeStyle = '#2B2A5C';
  c.lineWidth = u * 0.014;
  c.lineCap = 'round';
  c.beginPath();
  heart(c, w - u * 0.12, u * 0.03, u * 0.1, false);
  c.stroke();
  c.lineWidth = u * 0.006;
  c.beginPath();
  c.moveTo(w - u * 0.15, u * 0.1);
  c.lineTo(w - u * 0.15, u * 0.17);
  c.stroke();
  c.restore();
};

// ---------- Marmer: white marble + gold rule ----------

const marble: Paint = (c, w, h) => {
  fill(c, '#F4F2EE', w, h);
  const u = unit(w);
  const rnd = seeded(141);
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < (h / u) * 5; i++) {
    let x = rnd() * w;
    let y = rnd() * h;
    c.strokeStyle = `rgba(110, 110, 120, ${0.08 + rnd() * 0.18})`;
    c.lineWidth = Math.max(1, u * (0.001 + rnd() * 0.004));
    c.shadowColor = 'rgba(110, 110, 120, 0.3)';
    c.shadowBlur = u * 0.006;
    c.beginPath();
    c.moveTo(x, y);
    for (let k = 0; k < 6; k++) {
      const nx = x + (rnd() - 0.3) * u * 0.25;
      const ny = y + (rnd() - 0.5) * u * 0.25;
      c.quadraticCurveTo(x + (rnd() - 0.5) * u * 0.1, y + (rnd() - 0.5) * u * 0.1, nx, ny);
      x = nx;
      y = ny;
    }
    c.stroke();
  }
  c.restore();
  const m = u * 0.02;
  c.strokeStyle = '#C9A227';
  c.lineWidth = Math.max(1.5, u * 0.003);
  c.strokeRect(m, m, w - m * 2, h - m * 2);
};

// ---------- Segel Lilin: navy velvet + wax seal ----------

const velvet: Paint = (c, w, h) => {
  fill(c, '#1C2541', w, h);
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.07)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0)');
  g.addColorStop(1, 'rgba(255, 255, 255, 0.05)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  speckle(c, w, h, 151, 'rgba(0, 0, 0, 0.25)', 'rgba(255, 255, 255, 0.04)', 500);
};

const waxSeal: Paint = (c, w, h) => {
  const u = unit(w);
  const x = w - u * 0.15;
  const y = h * 0.72;
  const r = u * 0.085;
  const rnd = seeded(161);
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.45)';
  c.shadowBlur = u * 0.02;
  c.shadowOffsetY = u * 0.008;
  c.fillStyle = '#9F1239';
  c.beginPath();
  for (let i = 0; i <= 24; i++) {
    const a = (i / 24) * TAU;
    const rr = r * (0.92 + rnd() * 0.16);
    if (i) c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    else c.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(0, 0, 0, 0.25)';
  c.lineWidth = r * 0.08;
  c.beginPath();
  c.arc(x, y, r * 0.66, 0, TAU);
  c.stroke();
  c.fillStyle = 'rgba(0, 0, 0, 0.28)';
  heart(c, x, y - r * 0.32, r * 0.62);
  c.fillStyle = 'rgba(255, 255, 255, 0.18)';
  heart(c, x - r * 0.03, y - r * 0.35, r * 0.62);
  c.restore();
};

// ---------- Gatsby: black + gold deco ----------

const decoFan = (c: C, x: number, y: number, r: number, from: number, to: number) => {
  for (let k = 0; k <= 8; k++) {
    const a = from + ((to - from) * k) / 8;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    c.stroke();
  }
  for (const f of [0.45, 0.7, 1]) {
    c.beginPath();
    c.arc(x, y, r * f, from, to);
    c.stroke();
  }
};

const gatsby: Paint = (c, w, h) => {
  fill(c, '#0B0B0B', w, h);
  const u = unit(w);
  c.strokeStyle = 'rgba(212, 175, 55, 0.6)';
  c.lineWidth = Math.max(1, u * 0.003);
  decoFan(c, 0, 0, u * 0.25, 0, Math.PI / 2);
  decoFan(c, w, 0, u * 0.25, Math.PI / 2, Math.PI);
  decoFan(c, 0, h, u * 0.25, -Math.PI / 2, 0);
  decoFan(c, w, h, u * 0.25, Math.PI, Math.PI * 1.5);
  const m = u * 0.02;
  c.strokeStyle = '#D4AF37';
  c.strokeRect(m, m, w - m * 2, h - m * 2);
  c.strokeRect(m * 1.6, m * 1.6, w - m * 3.2, h - m * 3.2);
};

// ---------- Telegram: form + pasted ticker tape ----------

const telegramForm: Paint = (c, w, h) => {
  fill(c, '#F1E3B3', w, h);
  speckle(c, w, h, 171, 'rgba(120, 90, 30, 0.12)', 'rgba(255, 255, 255, 0.25)', 600);
  const u = unit(w);
  c.strokeStyle = 'rgba(150, 40, 30, 0.35)';
  c.lineWidth = Math.max(1, u * 0.002);
  for (let y = u * 0.06; y < h; y += u * 0.06) {
    c.beginPath();
    c.moveTo(u * 0.03, y);
    c.lineTo(w - u * 0.03, y);
    c.stroke();
  }
  c.strokeStyle = 'rgba(150, 40, 30, 0.6)';
  c.lineWidth = Math.max(2, u * 0.005);
  c.strokeRect(u * 0.015, u * 0.015, w - u * 0.03, h - u * 0.03);
};

function tickerStrip(c: C, x: number, y: number, text: string, u: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.font = `${Math.round(u * 0.04)}px "Special Elite", monospace`;
  const tw = c.measureText(text)?.width || text.length * u * 0.025;
  c.shadowColor = 'rgba(0, 0, 0, 0.25)';
  c.shadowBlur = u * 0.01;
  c.shadowOffsetY = u * 0.004;
  c.fillStyle = '#FBF7EC';
  c.fillRect(-tw / 2 - u * 0.025, -u * 0.03, tw + u * 0.05, u * 0.06);
  c.shadowColor = 'transparent';
  c.fillStyle = '#1F1B16';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(text, 0, u * 0.003);
  c.restore();
}

const telegramTape: Paint = (c, w, h) => {
  const u = unit(w);
  tickerStrip(c, w * 0.36, h * 0.3, 'KANGEN BERAT STOP', u, -0.05);
  tickerStrip(c, w * 0.62, h * 0.62, 'PULANG CEPAT STOP', u, 0.04);
};

// ---------- Album Sepia: brown album page ----------

const albumPage: Paint = (c, w, h) => {
  fill(c, '#3A2A1E', w, h);
  speckle(c, w, h, 181, 'rgba(0, 0, 0, 0.25)', 'rgba(255, 230, 190, 0.06)', 300);
  vignette(c, w, h, 0.4);
};

// ---------- Tahun Baru: fireworks ----------

const nightParty: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#0B1033');
  g.addColorStop(1, '#3B0F4F');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const rnd = seeded(191);
  c.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < (w * h) / 4000; i++) dot(c, rnd() * w, rnd() * h, rnd() * 1.2 + 0.3);
};

function firework(c: C, x: number, y: number, r: number, color: string, seed: number) {
  const rnd = seeded(seed);
  c.save();
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineCap = 'round';
  c.shadowColor = color;
  c.shadowBlur = r * 0.15;
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * TAU + rnd() * 0.1;
    const r0 = r * 0.25;
    const r1 = r * (0.75 + rnd() * 0.25);
    c.lineWidth = Math.max(1.5, r * 0.025);
    c.beginPath();
    c.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0);
    c.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1);
    c.stroke();
    dot(c, x + Math.cos(a) * (r1 + r * 0.08), y + Math.sin(a) * (r1 + r * 0.08), r * 0.03);
  }
  c.restore();
}

const fireworks: Paint = (c, w, h) => {
  const u = unit(w);
  firework(c, w - u * 0.16, u * 0.15, u * 0.18, '#FDE047', 1);
  firework(c, u * 0.14, h * 0.5, u * 0.14, '#F472B6', 2);
  firework(c, w - u * 0.13, h * 0.74, u * 0.12, '#67E8F9', 3);
};

// ---------- 17-an: merah putih ----------

const merahPutih: Paint = (c, w, h) => {
  fill(c, '#FFF8F5', w, h);
  const u = unit(w);
  c.fillStyle = 'rgba(220, 38, 38, 0.1)';
  for (let y = 0; y < h; y += u * 0.06) for (let x = (Math.round(y / (u * 0.06)) % 2) * u * 0.03; x < w; x += u * 0.06) dot(c, x, y, u * 0.006);
  c.fillStyle = '#DC2626';
  c.fillRect(0, 0, u * 0.025, h);
  c.fillRect(w - u * 0.025, 0, u * 0.025, h);
};

const benderaKecil: Paint = (c, w) => {
  const u = unit(w);
  const y0 = u * 0.015;
  const sag = u * 0.05;
  const n = 9;
  c.save();
  c.strokeStyle = '#7F1D1D';
  c.lineWidth = Math.max(1.5, u * 0.003);
  c.beginPath();
  c.moveTo(0, y0);
  c.quadraticCurveTo(w / 2, y0 + sag * 2, w, y0);
  c.stroke();
  c.shadowColor = 'rgba(0, 0, 0, 0.2)';
  c.shadowBlur = u * 0.008;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const x = t * w;
    const y = y0 + sag * 4 * t * (1 - t);
    const fw = w / n - u * 0.01;
    c.fillStyle = '#DC2626';
    c.beginPath();
    c.moveTo(x - fw / 2, y);
    c.lineTo(x + fw / 2, y);
    c.lineTo(x + fw / 2, y + u * 0.028);
    c.lineTo(x - fw / 2, y + u * 0.028);
    c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.moveTo(x - fw / 2, y + u * 0.028);
    c.lineTo(x + fw / 2, y + u * 0.028);
    c.lineTo(x, y + u * 0.075);
    c.closePath();
    c.fill();
  }
  c.restore();
};

// ---------- Imlek: red + gold clouds + lanterns ----------

const imlekRed: Paint = (c, w, h) => {
  fill(c, '#B91C1C', w, h);
  const u = unit(w);
  c.strokeStyle = 'rgba(252, 211, 77, 0.22)';
  c.lineWidth = Math.max(1.5, u * 0.003);
  const s = u * 0.16;
  for (let r = 0, y = s / 2; y < h + s; r++, y += s * 0.7)
    for (let x = (r % 2) * s * 0.5; x < w + s; x += s) {
      // auspicious cloud: a spiral with a tail
      c.beginPath();
      for (let t = 0; t < TAU * 1.6; t += 0.2) {
        const rr = s * 0.04 * t;
        const px = x + Math.cos(t) * rr;
        const py = y + Math.sin(t) * rr;
        if (t) c.lineTo(px, py);
        else c.moveTo(px, py);
      }
      c.stroke();
    }
};

// ---------- styles ----------

const F_PAMERAN = 0.17;

// ---------- Untukmu: painted night sky over the photos, a sea with a sailboat under them ----------

/** sky band height above the photos, as a fraction of the ornament unit; also the style's top margin */
const SKY_TOP = 0.42;

/** Soft watercolor blots: overlapping translucent discs, edges fading out. */
const wash = (c: C, x: number, y: number, w: number, h: number, colors: string[], count: number, seed: number, rMax: number) => {
  const rnd = seeded(seed);
  for (let i = 0; i < count; i++) {
    const cx = x + rnd() * w;
    const cy = y + rnd() * h;
    const r = rMax * (0.35 + rnd() * 0.65);
    const g = c.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, colors[i % colors.length]);
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.fillRect(cx - r, cy - r, r * 2, r * 2);
  }
};

const nightPaper: Paint = (c, w, h) => {
  fill(c, '#F5E9D8', w, h);
  const u = unit(w);
  wash(c, 0, 0, w, h, ['rgba(222, 200, 170, 0.12)', 'rgba(255, 252, 245, 0.4)'], Math.round((w * h) / 30000), 5, u * 0.16);
  speckle(c, w, h, 8, 'rgba(120, 90, 50, 0.08)', 'rgba(255, 255, 255, 0.25)', 900);
  // the sky: deep blue at the top, lighter toward the cloud bank
  const sky = u * SKY_TOP;
  const g = c.createLinearGradient(0, 0, 0, sky);
  g.addColorStop(0, '#0B2A5B');
  g.addColorStop(0.6, '#1D5FA8');
  g.addColorStop(1, '#6FB6E3');
  c.fillStyle = g;
  c.fillRect(0, 0, w, sky);
  wash(c, 0, 0, w, sky, ['rgba(8, 30, 80, 0.45)', 'rgba(110, 190, 235, 0.35)', 'rgba(40, 110, 190, 0.4)'], Math.round(w / 18), 13, u * 0.12);
  // stars: a sprinkle of small gold points, a few bigger five-pointed ones
  const rnd = seeded(21);
  for (let i = 0; i < w / 14; i++) {
    c.fillStyle = `rgba(255, 236, 170, ${0.4 + rnd() * 0.5})`;
    dot(c, rnd() * w, rnd() * sky * 0.75, rnd() * u * 0.003 + u * 0.001);
  }
  c.fillStyle = '#F4C542';
  c.strokeStyle = 'rgba(120, 80, 10, 0.5)';
  c.lineWidth = u * 0.002;
  for (const [fx, fy, r] of [[0.14, 0.2, 0.018], [0.33, 0.62, 0.012], [0.7, 0.16, 0.016], [0.6, 0.55, 0.011], [0.9, 0.42, 0.013]] as const) {
    star(c, w * fx, sky * fy, u * r, 5, 0.42);
    c.stroke();
  }
};

/**
 * A painted cloud: overlapping puffs with one outline around the whole shape (each puff is stroked
 * thick first, then all are filled over it), plus a few inner curls.
 */
const cloud = (c: C, x: number, y: number, r: number, puffs: Array<[number, number, number]>, seed: number) => {
  const u = r;
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(51, 65, 85, 0.75)';
  c.lineWidth = u * 0.09;
  for (const [px, py, pr] of puffs) {
    c.beginPath();
    c.arc(x + px * u, y + py * u, pr * u, 0, TAU);
    c.stroke();
  }
  for (const [px, py, pr] of puffs) {
    const cx = x + px * u;
    const cy = y + py * u;
    const g = c.createRadialGradient(cx - pr * u * 0.3, cy - pr * u * 0.4, pr * u * 0.1, cx, cy, pr * u);
    g.addColorStop(0, '#FFFFFF');
    g.addColorStop(0.65, '#E3EEF7');
    g.addColorStop(1, '#A9C6DD');
    c.fillStyle = g;
    c.beginPath();
    c.arc(cx, cy, pr * u, 0, TAU);
    c.fill();
  }
  const rnd = seeded(seed);
  c.strokeStyle = 'rgba(71, 85, 105, 0.4)';
  c.lineWidth = u * 0.022;
  c.lineCap = 'round';
  for (const [px, py, pr] of puffs) {
    if (rnd() < 0.45) continue;
    const a = rnd() * TAU;
    c.beginPath();
    c.arc(x + px * u, y + (py + pr * 0.2) * u, pr * u * 0.32, a, a + Math.PI * 1.1);
    c.stroke();
  }
  c.restore();
};

/** a bank of puffs along a line, from (x0, y0) to (x1, y1) */
const bank = (x0: number, y0: number, x1: number, y1: number, n: number, seed: number): Array<[number, number, number]> => {
  const rnd = seeded(seed);
  return Array.from({ length: n }, (_, i) => {
    const t = i / Math.max(1, n - 1);
    return [x0 + (x1 - x0) * t + (rnd() - 0.5) * 0.3, y0 + (y1 - y0) * t + (rnd() - 0.5) * 0.35, 0.55 + rnd() * 0.45] as [number, number, number];
  });
};

const moon = (c: C, x: number, y: number, r: number) => {
  c.save();
  const glow = c.createRadialGradient(x, y, r * 0.8, x, y, r * 2.2);
  glow.addColorStop(0, 'rgba(253, 224, 140, 0.45)');
  glow.addColorStop(1, 'rgba(253, 224, 140, 0)');
  c.fillStyle = glow;
  c.fillRect(x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#FDE68A');
  g.addColorStop(0.7, '#F5A524');
  g.addColorStop(1, '#D97706');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
  c.strokeStyle = 'rgba(146, 64, 14, 0.6)';
  c.lineWidth = r * 0.06;
  c.stroke();
  const rnd = seeded(3);
  c.fillStyle = 'rgba(180, 83, 9, 0.35)';
  for (let i = 0; i < 9; i++) {
    const a = rnd() * TAU;
    const d = rnd() * r * 0.7;
    dot(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.06 + rnd() * 0.1));
  }
  c.restore();
};

/** rows of rolling waves with curled crests and foam, filling from y down to the bottom */
const waves = (c: C, w: number, y: number, h: number, u: number, row: number) => {
  const amp = u * 0.034;
  const step = u * 0.13;
  const shift = (row % 2) * step * 0.5;
  c.save();
  c.beginPath();
  c.moveTo(-step, h);
  for (let x = -step + shift; x < w + step; x += step) {
    c.quadraticCurveTo(x + step * 0.25, y - amp * 1.4, x + step * 0.55, y - amp * 0.4);
    c.quadraticCurveTo(x + step * 0.8, y + amp * 0.6, x + step, y);
  }
  c.lineTo(w + step, h);
  c.closePath();
  const g = c.createLinearGradient(0, y - amp, 0, h);
  g.addColorStop(0, ['#BFDDF0', '#8CC0E3', '#5C9FD1'][row % 3]);
  g.addColorStop(1, '#2F6FAE');
  c.fillStyle = g;
  c.fill();
  c.strokeStyle = 'rgba(30, 58, 110, 0.7)';
  c.lineWidth = u * 0.004;
  c.stroke();
  // curls under each crest and foam dots along it
  const rnd = seeded(40 + row);
  for (let x = -step + shift; x < w + step; x += step) {
    c.beginPath();
    c.arc(x + step * 0.5, y - amp * 0.1, amp * 0.55, Math.PI * 0.9, Math.PI * 2.2);
    c.stroke();
    c.fillStyle = 'rgba(255, 255, 255, 0.85)';
    for (let k = 0; k < 4; k++) dot(c, x + step * (0.2 + rnd() * 0.4), y - amp * (0.6 + rnd() * 0.6), u * (0.002 + rnd() * 0.003));
  }
  c.restore();
};

const sailboat = (c: C, x: number, base: number, s: number) => {
  c.save();
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(71, 85, 105, 0.85)';
  c.lineWidth = s * 0.012;
  // hull
  c.fillStyle = '#E7E2D8';
  c.beginPath();
  c.moveTo(x - s * 0.5, base - s * 0.1);
  c.lineTo(x + s * 0.52, base - s * 0.12);
  c.lineTo(x + s * 0.36, base + s * 0.02);
  c.lineTo(x - s * 0.4, base + s * 0.02);
  c.closePath();
  c.fill();
  c.stroke();
  // three masts with billowing sails
  for (const [mx, mh] of [[-0.28, 0.72], [0.02, 0.9], [0.3, 0.68]] as const) {
    const px = x + s * mx;
    c.beginPath();
    c.moveTo(px, base - s * 0.1);
    c.lineTo(px, base - s * mh);
    c.stroke();
    for (const [t0, t1] of [[0.18, 0.4], [0.44, 0.66], [0.7, 0.88]] as const) {
      if (t1 * mh > mh) continue;
      const y0 = base - s * mh * (1 - t0 + 0.08);
      const y1 = base - s * mh * (1 - t1 + 0.08);
      const half = s * 0.13 * (1.15 - t0 * 0.6);
      c.fillStyle = 'rgba(248, 246, 240, 0.95)';
      c.beginPath();
      c.moveTo(px - half, y1);
      c.quadraticCurveTo(px, y1 - s * 0.03, px + half, y1);
      c.quadraticCurveTo(px + half * 1.15, (y0 + y1) / 2, px + half, y0);
      c.lineTo(px - half, y0);
      c.quadraticCurveTo(px - half * 0.85, (y0 + y1) / 2, px - half, y1);
      c.fill();
      c.stroke();
    }
  }
  c.restore();
};

const mountain = (c: C, x: number, base: number, s: number) => {
  c.save();
  c.lineJoin = 'round';
  const g = c.createLinearGradient(0, base - s, 0, base);
  g.addColorStop(0, '#9FB2C8');
  g.addColorStop(1, '#D9E2EC');
  c.fillStyle = g;
  c.strokeStyle = 'rgba(51, 65, 85, 0.7)';
  c.lineWidth = s * 0.012;
  c.beginPath();
  c.moveTo(x - s * 0.9, base);
  c.lineTo(x - s * 0.12, base - s * 0.95);
  c.lineTo(x + s * 0.05, base - s);
  c.lineTo(x + s * 0.9, base);
  c.closePath();
  c.fill();
  c.stroke();
  // snow cap with a ragged edge and a few ridge strokes
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.moveTo(x - s * 0.12, base - s * 0.95);
  c.lineTo(x + s * 0.05, base - s);
  c.lineTo(x + s * 0.27, base - s * 0.74);
  c.lineTo(x + s * 0.14, base - s * 0.78);
  c.lineTo(x + s * 0.04, base - s * 0.7);
  c.lineTo(x - s * 0.08, base - s * 0.8);
  c.lineTo(x - s * 0.3, base - s * 0.72);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(51, 65, 85, 0.35)';
  for (const [a, b] of [[-0.3, -0.72], [0.04, -0.7], [0.27, -0.74]] as const) {
    c.beginPath();
    c.moveTo(x + s * a, base + s * b);
    c.lineTo(x + s * (a * 1.6), base - s * 0.15);
    c.stroke();
  }
  c.restore();
};

const pine = (c: C, x: number, base: number, s: number) => {
  c.save();
  c.strokeStyle = '#5B3A1E';
  c.lineWidth = s * 0.05;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x - s * 0.15, base - s * 0.5, x + s * 0.05, base - s);
  c.stroke();
  // flat layered foliage, like a painted bonsai pine
  for (const [dx, dy, rw] of [[-0.25, -0.45, 0.32], [0.22, -0.62, 0.3], [-0.05, -0.85, 0.28], [0.1, -1.02, 0.2]] as const) {
    c.fillStyle = '#4D7C3A';
    c.strokeStyle = 'rgba(30, 60, 30, 0.7)';
    c.lineWidth = s * 0.015;
    c.beginPath();
    c.ellipse(x + s * dx, base + s * dy, s * rw, s * rw * 0.32, 0, 0, TAU);
    c.fill();
    c.stroke();
    c.fillStyle = 'rgba(160, 200, 120, 0.5)';
    c.beginPath();
    c.ellipse(x + s * dx - s * rw * 0.2, base + s * dy - s * rw * 0.1, s * rw * 0.55, s * rw * 0.12, 0, 0, TAU);
    c.fill();
  }
  c.restore();
};

const nightSkyOver: Paint = (c, w, h) => {
  const u = unit(w);
  const sky = u * SKY_TOP;
  // cloud banks: heavy in the top corners, draping a little over the top photo edges
  cloud(c, 0, sky * 0.25, u * 0.1, bank(-0.6, -0.8, 1.6, 2.6, 6, 1), 11);
  cloud(c, w, sky * 0.3, u * 0.1, bank(0.6, -0.8, -1.8, 2.2, 6, 2), 12);
  const r = u * 0.075;
  const n = Math.ceil(w / (r * 0.95)) + 1;
  const edge = bank(-0.5, 0, w / r + 0.5, 0, n, 3).map(([px, py, pr]): [number, number, number] => {
    const t = Math.abs(px * r - w / 2) / (w / 2);
    return [px, py + 0.3 - t * t * 0.8, pr * (0.95 + t * 0.35)];
  });
  cloud(c, 0, sky, r, edge, 13);
  moon(c, w - u * 0.16, sky * 0.76, u * 0.05);
  cloud(c, w - u * 0.1, sky * 0.95, u * 0.06, bank(-1.8, 0.1, 1.2, -0.1, 5, 6), 16);
  // title in carved silver capitals, a short script line above it
  c.save();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = `${u * 0.04}px "Pinyon Script", cursive`;
  c.fillStyle = '#E8F1FA';
  c.fillText('dari aku,', w / 2 - u * 0.17, sky * 0.2);
  c.font = `${u * 0.12}px "Cinzel Decorative", serif`;
  const tw = Math.min(w * 0.8, c.measureText?.('UNTUKMU')?.width ?? 0);
  const silver = c.createLinearGradient(0, sky * 0.32, 0, sky * 0.58);
  silver.addColorStop(0, '#FFFFFF');
  silver.addColorStop(0.5, '#B8C4D2');
  silver.addColorStop(1, '#EEF2F7');
  c.shadowColor = 'rgba(5, 15, 40, 0.6)';
  c.shadowBlur = u * 0.02;
  c.shadowOffsetY = u * 0.006;
  c.lineWidth = u * 0.006;
  c.strokeStyle = '#1E2B45';
  c.strokeText('UNTUKMU', w / 2, sky * 0.45, tw || undefined);
  c.shadowColor = 'transparent';
  c.fillStyle = silver;
  c.fillText('UNTUKMU', w / 2, sky * 0.45, tw || undefined);
  c.restore();
  // the sea along the bottom: mountain and pine on the right, a ship sailing on the left
  const sea = h - u * 0.17;
  mountain(c, w - u * 0.24, sea + u * 0.03, u * 0.22);
  pine(c, w - u * 0.07, sea + u * 0.04, u * 0.22);
  waves(c, w, sea, h, u, 0);
  sailboat(c, u * 0.2, sea + u * 0.05, u * 0.3);
  waves(c, w, sea + u * 0.06, h, u, 1);
  waves(c, w, sea + u * 0.12, h, u, 2);
};

export const shapeStyles: StyleDef[] = [
  artStyle({ id: 'tkp', label: 'TKP Kangen', category: 'casual', paper: '#3B3B3F', ink: '#FFFFFF', muted: '#FACC15', pad: 72, gap: 34, photoRadius: 0,
    photo: { shape: 'rect', tilt: 3.5, shift: 0.025 },
    photoBorder: ['#F5F5F4', 0.01],
    fonts: ['Bungee', 'Anton'],
    background: concrete,
    overlay: tkpOverlay,
    art: [{ src: 'mag-glass', at: 'tr', size: 0.475, dx: -0.03, dy: 0.02, rot: 24, bare: true }, { src: 'fingerprint', at: 'l', y: 0.5, size: 0.199, dx: -0.07, dy: 0, rot: -12, bare: true }, { src: 'handcuffs', at: 'r', y: 0.8, size: 0.4, dx: -0.07, dy: 0, rot: -18, bare: true }, { word: 'TKP: TEMPAT KEJADIAN PERASAAN', font: 'Anton', look: 'dymo', bg: '#B91C1C', color: '#FFFFFF', outline: '#FFFFFF', at: 'foot', size: 0.05 }] }),
  artStyle({ id: 'surat-kaleng', label: 'Surat Kaleng', category: 'casual', paper: '#E9E4D8', ink: '#111111', muted: '#B91C1C', pad: 64, gap: 30, photoRadius: 0,
    photo: { shape: 'torn', tilt: 3, shift: 0.03, paper: '#FFFFFF' },
    background: newsprint,
    art: [{ word: 'DICULIK RINDU', font: 'Anton', look: 'ransom', color: '#111111', outline: '#111111', at: 'foot', size: 0.085 }] }),
  artStyle({ id: 'papan-jadwal', label: 'Papan Jadwal', category: 'casual', paper: '#121212', ink: '#FDE68A', muted: '#FDE68A', pad: 34, gap: 14, photoRadius: 4,
    background: board,
    art: [{ word: 'TUJUAN: KAMU', font: 'Bungee', look: 'flap', bg: '#262626', color: '#FDE68A', outline: '#FDE68A', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'neon-malam', label: 'Neon Malam', category: 'casual', paper: '#2A1F2D', ink: '#FFFFFF', muted: '#F9A8D4', pad: 84, gap: 40, photoRadius: 10,
    photoBorder: ['#F0ABFC', 0.004],
    background: brick,
    overlay: neonOverlay,
    art: [{ word: 'buka 24 jam buat kamu', font: 'Neonderthaw', look: 'neon', color: '#F472B6', outline: '#F472B6', at: 'foot', size: 0.11 }] }),
  artStyle({ id: 'papan-kapur', label: 'Papan Kapur', category: 'casual', paper: CHALKBOARD, ink: '#F5F5F0', muted: '#FDE68A', pad: 66, gap: 32, photoRadius: 2,
    photoBorder: ['rgba(245, 245, 240, 0.8)', 0.004],
    fonts: ['Rock Salt'],
    photo: { shape: 'polaroid', tilt: 2.5, shift: 0.02, tape: 'rgba(245, 245, 240, 0.7)' },
    background: chalkboard,
    overlay: chalkOverlay,
    art: [{ word: 'pelajaran hari ini: kita', font: 'Rock Salt', look: 'chalk', bg: CHALKBOARD, color: '#F5F5F0', outline: '#F5F5F0', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'arcade', label: 'Arcade', category: 'casual', paper: '#0B0B1E', ink: '#FFFFFF', muted: '#FDE047', pad: 30, gap: 12, photoRadius: 0,
    photoBorder: ['#22D3EE', 0.008],
    fonts: ['Press Start 2P'],
    background: crt,
    overlay: arcadeHud,
    art: [{ word: 'PLAYER 2 JOINED', font: 'Press Start 2P', look: 'arcade', color: '#FB923C', outline: '#7C2D12', at: 'foot', size: 0.085 }] }),
  artStyle({ id: 'grafiti', label: 'Grafiti', category: 'casual', paper: '#B9B6AF', ink: '#111111', muted: '#831843', pad: 74, gap: 36, photoRadius: 4,
    photoBorder: ['#111111', 0.006],
    photo: { shape: 'rect', tilt: 1.8 },
    background: sprayWall,
    overlay: sprayCrown,
    captionHalo: '#FFFFFF',
    art: [{ word: 'kita pernah di sini', font: 'Sedgwick Ave Display', look: 'spray', color: '#EC4899', outline: '#111111', at: 'foot', size: 0.1 }] }),
  artStyle({ id: 'paket', label: 'Paket Kardus', category: 'casual', paper: '#C49A63', ink: '#1F1B16', muted: '#4A2E0F', pad: 66, gap: 30, photoRadius: 0,
    photo: { shape: 'polaroid', tilt: 3, shift: 0.03 },
    photoBorder: ['#FFFFFF', 0.008],
    fonts: ['Stardos Stencil'],
    background: cardboard,
    overlay: fragile,
    art: [{ word: 'ISI: KENANGAN', font: 'Stardos Stencil', look: 'stencil', color: '#1F1B16', outline: '#1F1B16', at: 'foot', size: 0.085 }] }),
  artStyle({ id: 'chat', label: 'Chat', category: 'casual', paper: '#E7E2F7', ink: '#1F1B2E', muted: '#5B21B6', pad: 70, gap: 36, photoRadius: 16,
    background: chatWall,
    overlay: chatBubbles,
    art: [{ word: 'lagi apa? 👀', font: 'Righteous', look: 'bubble', bg: '#FFFFFF', color: '#1F1B2E', outline: '#1F1B2E', at: 'foot', size: 0.065 }] }),
  artStyle({ id: 'road-trip', label: 'Road Trip', category: 'casual', paper: '#EFE9DA', ink: '#1F2937', muted: '#9F1239', pad: 70, gap: 30, photoRadius: 8,
    photoBorder: ['#FFFFFF', 0.01],
    photo: { shape: 'polaroid', tilt: 4, shift: 0.04 },
    background: roadMap,
    overlay: route,
    art: [{ src: 'camper', at: 'tr', size: 0.425, dx: -0.03, dy: 0.02, rot: 6, bare: true }, { word: 'KM 0 · MENUJU KAMU', font: 'Overpass', look: 'roadsign', bg: '#0F6B3A', color: '#FFFFFF', outline: '#FFFFFF', at: 'foot', size: 0.055 }] }),
  artStyle({ id: 'perangko', label: 'Album Perangko', category: 'vintage', paper: '#1A1D22', ink: '#F3E9D2', muted: '#D4AF37', pad: 66, gap: 34, photoRadius: 0,
    photo: { shape: 'stamp', tilt: 1.5, paper: '#FFFDF5' },
    fonts: ['Special Elite'],
    background: stockBook,
    overlay: postmarkOverlay,
    art: [{ src: 'stamp-old', at: 'tr', size: 0.425, dx: -0.03, dy: 0.02, rot: 14, bare: true }, { src: 'mag-plain', at: 'l', y: 0.72, size: 0.45, dx: -0.07, dy: 0, rot: -25, bare: true }, { word: 'Republik Rindu', font: 'Cinzel Decorative', look: 'flat', color: '#D4AF37', outline: '#D4AF37', at: 'foot', size: 0.075 }] }),
  artStyle({ id: 'pameran', label: 'Pameran', category: 'elegan', paper: '#16423F', ink: '#F3E9D2', muted: '#D4AF37', photoRadius: 0, footer: F_PAMERAN,
    photoBorder: ['#C9A227', 0.016],
    background: museumWall,
    overlay: ropeOverlay(F_PAMERAN),
    art: [{ word: 'Karya Agung Kita', font: 'Cinzel Decorative', look: 'label', bg: '#D9B65A', color: '#3B2A0B', outline: '#8A6A1F', at: 'foot', size: 0.055 }] }),
  artStyle({ id: 'letterpress', label: 'Letterpress', category: 'elegan', paper: '#F6F1E8', ink: '#5B4A35', muted: '#6E5737', photoRadius: 0,
    photo: { shape: 'arch', paper: '#FFFFFF' },
    background: cottonCard,
    art: [{ word: 'Untuk Selamanya', font: 'Pinyon Script', look: 'emboss', color: '#B8A07E', outline: '#B8A07E', at: 'foot', size: 0.11 }] }),
  artStyle({ id: 'diary', label: 'Diary', category: 'manis', paper: '#FFFCF7', ink: '#3B1F2B', muted: '#BE185D', pad: 66, gap: 32, photoRadius: 0,
    photo: { shape: 'rect', tilt: 3, shift: 0.03, tape: '#F9A8D4' },
    background: dotGrid,
    overlay: doodles,
    art: [{ word: 'dear diary, hari ini seru!', font: 'Gochi Hand', look: 'highlight', bg: '#FDE68A', color: '#3B1F2B', outline: '#3B1F2B', at: 'foot', size: 0.075, rot: -2 }] }),
  artStyle({ id: 'papan-kata', label: 'Papan Kata', category: 'manis', paper: '#E9DCC0', ink: '#4A2C0F', muted: '#9A3412', photoRadius: 6,
    photoBorder: ['#FFFFFF', 0.008],
    background: gameBoard,
    art: [{ word: 'KAMU & AKU', font: 'Abril Fatface', look: 'tiles', color: '#3B2A14', outline: '#3B2A14', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'cap-bibir', label: 'Cap Bibir', category: 'manis', paper: '#FBE3EC', ink: '#881337', muted: '#BE123C', pad: 64, gap: 32, photoRadius: 8,
    photoBorder: ['#FFFFFF', 0.008],
    fonts: ['Pinyon Script'],
    photo: { shape: 'polaroid', tilt: 3, shift: 0.02 },
    background: blush,
    overlay: kissOverlay,
    art: [{ word: 'dicium dari jauh', font: 'Shrikhand', look: 'flat', color: '#BE123C', outline: '#BE123C', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'sweater-natal', label: 'Sweater Natal', category: 'musiman', paper: KNIT_RED, ink: '#FFFFFF', muted: '#FDE68A', pad: 62, gap: 30, photoRadius: 6,
    photoBorder: ['#F8FAFC', 0.01],
    photo: { shape: 'rect', tilt: 2 },
    background: sweater,
    art: [{ src: 'candy-cane', at: 'tl', size: 0.204, dx: -0.03, dy: 0.02, rot: -20, bare: true }, { src: 'gingerbread', at: 'r', y: 0.55, size: 0.253, dx: -0.07, dy: 0, rot: 12, bare: true }, { src: 'cocoa-mug', at: 'l', y: 0.84, size: 0.315, dx: -0.07, dy: 0, rot: -4, bare: true }, { word: 'SELAMAT NATAL', font: 'Anton', look: 'knit', color: '#F8FAFC', outline: '#F8FAFC', at: 'foot', size: 0.1 }] }),
  artStyle({ id: 'jendela-lebaran', label: 'Jendela Lebaran', category: 'musiman', paper: '#0B3B2E', ink: '#F3E9D2', muted: '#E9C46A', pad: 62, gap: 30, photoRadius: 0,
    photo: { shape: 'arch', paper: '#D4AF37' },
    background: emerald,
    overlay: crescent,
    art: [{ word: 'Minal Aidin wal Faizin', font: 'Cinzel Decorative', look: 'foil', color: '#F2D27A', outline: '#8A6A1F', at: 'foot', size: 0.065 }] }),
  artStyle({ id: 'balon-ultah', label: 'Balon Ultah', category: 'musiman', paper: '#FDF4FF', ink: '#581C87', muted: '#A21CAF', pad: 64, gap: 34, photoRadius: 14,
    photoBorder: ['#FFFFFF', 0.01],
    photo: { shape: 'polaroid', tilt: 3, shift: 0.025 },
    background: party,
    art: [{ word: 'HAPPY BDAY!', font: 'Bagel Fat One', look: 'foil', color: '#F0ABFC', outline: '#A21CAF', at: 'foot', size: 0.11 }] }),
  // ---------- Manis ----------
  artStyle({ id: 'permen', label: 'Toko Permen', category: 'manis', paper: '#FFF5FA', ink: '#831843', muted: '#9D174D', pad: 62, gap: 32, photoRadius: 0,
    photo: { shape: 'wavy', paper: '#FFFFFF' },
    background: candyStripes,
    art: [{ word: 'manis banget', font: 'Bagel Fat One', look: 'candy', color: '#F472B6', outline: '#831843', at: 'foot', size: 0.095 }] }),
  artStyle({ id: 'kado', label: 'Kado', category: 'manis', paper: '#CDEFE3', ink: '#064E3B', muted: '#065F46', pad: 62, gap: 30, photoRadius: 6,
    photoBorder: ['#FFFFFF', 0.01],
    photo: { shape: 'polaroid', tilt: 2.5 },
    background: wrapping,
    overlay: ribbon,
    art: [{ src: 'balloon-heart', at: 'tl', size: 0.22, dx: -0.03, dy: 0.02, rot: -8, bare: true }, { src: 'bow-yellow', at: 'r', y: 0.5, size: 0.375, dx: -0.07, dy: 0, rot: 15, bare: true }, { src: 'gift-red', at: 'l', y: 0.84, size: 0.4, dx: -0.07, dy: 0, rot: -8, bare: true }, { word: 'untukmu, sayang', font: 'Gochi Hand', look: 'tag', bg: '#FFF1D6', color: '#7F1D1D', outline: '#B45309', at: 'foot', size: 0.07 }] }),
  artStyle({ id: 'embun', label: 'Jendela Embun', category: 'manis', paper: '#B9B4D6', ink: '#1E1B4B', muted: '#312E81', pad: 70, gap: 40, photoRadius: 14,
    background: fogWindow,
    overlay: fogHeart,
    captionHalo: '#E9E7F5',
    art: [{ word: 'kangen kamu', font: 'Gochi Hand', look: 'fog', color: '#1E1B4B', outline: '#1E1B4B', at: 'foot', size: 0.11 }] }),
  // ---------- Elegan ----------
  artStyle({ id: 'marmer', label: 'Marmer Emas', category: 'elegan', paper: '#F4F2EE', ink: '#3F3A33', muted: '#6B5418', pad: 80, gap: 44, photoRadius: 0,
    photoBorder: ['#C9A227', 0.008],
    background: marble,
    art: [{ word: 'Bersama Selamanya', font: 'Pinyon Script', look: 'foil', color: '#E2C26B', outline: '#8A6A1F', at: 'foot', size: 0.1 }] }),
  artStyle({ id: 'segel-lilin', label: 'Segel Lilin', category: 'elegan', paper: '#1C2541', ink: '#F3E9D2', muted: '#E9D8A6', pad: 70, gap: 36, photoRadius: 0,
    photoBorder: ['#F3E9D2', 0.012],
    background: velvet,
    overlay: waxSeal,
    art: [{ word: 'Dengan Cinta', font: 'Pinyon Script', look: 'flat', color: '#F3E9D2', outline: '#F3E9D2', at: 'foot', size: 0.11 }] }),
  artStyle({ id: 'untukmu', label: 'Untukmu', category: 'elegan', paper: '#F5E9D8', ink: '#1E2B45', muted: '#3B5578', pad: 56, top: Math.round(720 * SKY_TOP) + 24, gap: 28, photoRadius: 2,
    photoBorder: ['#FFFFFF', 0.006],
    captionHalo: '#F5E9D8',
    footer: 0.18,
    fonts: ['Cinzel Decorative', 'Pinyon Script'],
    background: nightPaper,
    overlay: nightSkyOver,
    art: [] }),
  artStyle({ id: 'gatsby', label: 'Gatsby', category: 'elegan', paper: '#0B0B0B', ink: '#F3E9D2', muted: '#D4AF37', pad: 76, gap: 40, photoRadius: 0,
    photoBorder: ['#D4AF37', 0.01],
    background: gatsby,
    art: [{ word: 'MALAM GEMERLAP', font: 'Limelight', look: 'deco', bg: '#0B0B0B', color: '#D4AF37', outline: '#8A6A1F', at: 'foot', size: 0.075 }] }),
  // ---------- Vintage ----------
  artStyle({ id: 'telegram', label: 'Telegram', category: 'vintage', paper: '#F1E3B3', ink: '#1F1B16', muted: '#7F1D1D', pad: 60, gap: 28, photoRadius: 0,
    photoBorder: ['#FFFFFF', 0.008],
    fonts: ['Special Elite'],
    photo: { shape: 'rect', tilt: 1.5, shift: 0.02 },
    background: telegramForm,
    overlay: telegramTape,
    art: [{ word: 'TERIMA KASIH STOP', font: 'Special Elite', look: 'ticker', color: '#1F1B16', outline: '#1F1B16', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'album-sepia', label: 'Album Sepia', category: 'vintage', paper: '#3A2A1E', ink: '#F5EBDD', muted: '#E7D3B5', pad: 74, gap: 42, photoRadius: 0,
    photo: { shape: 'rect', tilt: 1.5, mounts: '#C8B08A' },
    background: albumPage,
    art: [{ word: "liburan kita '26", font: 'Gochi Hand', look: 'flat', color: '#F5EBDD', outline: '#F5EBDD', at: 'foot', size: 0.095, rot: -3 }] }),
  // ---------- Musiman ----------
  artStyle({ id: 'tahun-baru', label: 'Tahun Baru', category: 'musiman', paper: '#0B1033', ink: '#FFFFFF', muted: '#FDE68A', pad: 66, gap: 34, photoRadius: 10,
    photoBorder: ['#FDE68A', 0.006],
    background: nightParty,
    overlay: fireworks,
    art: [{ word: 'Selamat Tahun Baru', font: 'Shrikhand', look: 'glitter', color: '#E9C46A', outline: '#7A5A12', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'merdeka', label: '17 Agustus', category: 'musiman', paper: '#FFF8F5', ink: '#7F1D1D', muted: '#B91C1C', pad: 60, gap: 28, photoRadius: 6,
    photoBorder: ['#DC2626', 0.008],
    background: merahPutih,
    overlay: benderaKecil,
    art: [{ word: 'MERDEKA!', font: 'Bungee', look: 'retro', color: '#DC2626', outline: '#7F1D1D', at: 'foot', size: 0.1 }] }),
  artStyle({ id: 'imlek', label: 'Imlek', category: 'musiman', paper: '#B91C1C', ink: '#FFFFFF', muted: '#FDE68A', pad: 62, gap: 30, photoRadius: 4,
    photoBorder: ['#FCD34D', 0.01],
    background: imlekRed,
    art: [{ word: 'Gong Xi Fa Cai', font: 'Kaushan Script', look: 'sticker', color: '#FCD34D', outline: '#7F1D1D', at: 'foot', size: 0.1 }] }),
];
