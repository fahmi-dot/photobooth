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
  evidenceMarker(c, w * 0.86, h * 0.4, u * 0.13, 1);
  evidenceMarker(c, w * 0.13, h * 0.78, u * 0.13, 2);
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

// ---------- styles ----------

const F_PAMERAN = 0.17;

export const shapeStyles: StyleDef[] = [
  artStyle({ id: 'tkp', label: 'TKP Kangen', category: 'casual', paper: '#3B3B3F', ink: '#FFFFFF', muted: '#FACC15', photoRadius: 0,
    photo: { shape: 'rect', tilt: 1.5 },
    photoBorder: ['#F5F5F4', 0.01],
    fonts: ['Bungee', 'Anton'],
    background: concrete,
    overlay: tkpOverlay,
    art: [{ word: 'TKP: TEMPAT KEJADIAN PERASAAN', font: 'Anton', look: 'dymo', bg: '#B91C1C', color: '#FFFFFF', outline: '#FFFFFF', at: 'foot', size: 0.05 }] }),
  artStyle({ id: 'surat-kaleng', label: 'Surat Kaleng', category: 'casual', paper: '#E9E4D8', ink: '#111111', muted: '#B91C1C', photoRadius: 0,
    photo: { shape: 'torn', tilt: 1.5, paper: '#FFFFFF' },
    background: newsprint,
    art: [{ word: 'DICULIK RINDU', font: 'Anton', look: 'ransom', color: '#111111', outline: '#111111', at: 'foot', size: 0.085 }] }),
  artStyle({ id: 'papan-jadwal', label: 'Papan Jadwal', category: 'casual', paper: '#121212', ink: '#FDE68A', muted: '#FDE68A', photoRadius: 4,
    background: board,
    art: [{ word: 'TUJUAN: KAMU', font: 'Bungee', look: 'flap', bg: '#262626', color: '#FDE68A', outline: '#FDE68A', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'neon-malam', label: 'Neon Malam', category: 'casual', paper: '#2A1F2D', ink: '#FFFFFF', muted: '#F9A8D4', photoRadius: 10,
    photoBorder: ['#F0ABFC', 0.004],
    background: brick,
    overlay: neonOverlay,
    art: [{ word: 'buka 24 jam buat kamu', font: 'Neonderthaw', look: 'neon', color: '#F472B6', outline: '#F472B6', at: 'foot', size: 0.11 }] }),
  artStyle({ id: 'papan-kapur', label: 'Papan Kapur', category: 'casual', paper: CHALKBOARD, ink: '#F5F5F0', muted: '#FDE68A', photoRadius: 2,
    photoBorder: ['rgba(245, 245, 240, 0.8)', 0.004],
    fonts: ['Rock Salt'],
    background: chalkboard,
    overlay: chalkOverlay,
    art: [{ word: 'pelajaran hari ini: kita', font: 'Rock Salt', look: 'chalk', bg: CHALKBOARD, color: '#F5F5F0', outline: '#F5F5F0', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'perangko', label: 'Album Perangko', category: 'vintage', paper: '#1A1D22', ink: '#F3E9D2', muted: '#D4AF37', photoRadius: 0,
    photo: { shape: 'stamp', tilt: 1.5, paper: '#FFFDF5' },
    fonts: ['Special Elite'],
    background: stockBook,
    overlay: postmarkOverlay,
    art: [{ word: 'Republik Rindu', font: 'Cinzel Decorative', look: 'flat', color: '#D4AF37', outline: '#D4AF37', at: 'foot', size: 0.075 }] }),
  artStyle({ id: 'pameran', label: 'Pameran', category: 'elegan', paper: '#16423F', ink: '#F3E9D2', muted: '#D4AF37', photoRadius: 0, footer: F_PAMERAN,
    photoBorder: ['#C9A227', 0.016],
    background: museumWall,
    overlay: ropeOverlay(F_PAMERAN),
    art: [{ word: 'Karya Agung Kita', font: 'Cinzel Decorative', look: 'label', bg: '#D9B65A', color: '#3B2A0B', outline: '#8A6A1F', at: 'foot', size: 0.055 }] }),
  artStyle({ id: 'letterpress', label: 'Letterpress', category: 'elegan', paper: '#F6F1E8', ink: '#5B4A35', muted: '#6E5737', photoRadius: 0,
    photo: { shape: 'arch', paper: '#FFFFFF' },
    background: cottonCard,
    art: [{ word: 'Untuk Selamanya', font: 'Pinyon Script', look: 'emboss', color: '#B8A07E', outline: '#B8A07E', at: 'foot', size: 0.11 }] }),
  artStyle({ id: 'diary', label: 'Diary', category: 'manis', paper: '#FFFCF7', ink: '#3B1F2B', muted: '#BE185D', photoRadius: 0,
    photo: { shape: 'rect', tilt: 2.5, tape: '#F9A8D4' },
    background: dotGrid,
    overlay: doodles,
    art: [{ word: 'dear diary, hari ini seru!', font: 'Gochi Hand', look: 'highlight', bg: '#FDE68A', color: '#3B1F2B', outline: '#3B1F2B', at: 'foot', size: 0.075, rot: -2 }] }),
  artStyle({ id: 'papan-kata', label: 'Papan Kata', category: 'manis', paper: '#E9DCC0', ink: '#4A2C0F', muted: '#9A3412', photoRadius: 6,
    photoBorder: ['#FFFFFF', 0.008],
    background: gameBoard,
    art: [{ word: 'KAMU & AKU', font: 'Abril Fatface', look: 'tiles', color: '#3B2A14', outline: '#3B2A14', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'cap-bibir', label: 'Cap Bibir', category: 'manis', paper: '#FBE3EC', ink: '#881337', muted: '#BE123C', photoRadius: 8,
    photoBorder: ['#FFFFFF', 0.008],
    fonts: ['Pinyon Script'],
    background: blush,
    overlay: kissOverlay,
    art: [{ word: 'dicium dari jauh', font: 'Shrikhand', look: 'flat', color: '#BE123C', outline: '#BE123C', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'sweater-natal', label: 'Sweater Natal', category: 'musiman', paper: KNIT_RED, ink: '#FFFFFF', muted: '#FDE68A', photoRadius: 6,
    photoBorder: ['#F8FAFC', 0.01],
    background: sweater,
    art: [{ word: 'SELAMAT NATAL', font: 'Anton', look: 'knit', color: '#F8FAFC', outline: '#F8FAFC', at: 'foot', size: 0.1 }] }),
  artStyle({ id: 'jendela-lebaran', label: 'Jendela Lebaran', category: 'musiman', paper: '#0B3B2E', ink: '#F3E9D2', muted: '#E9C46A', photoRadius: 0,
    photo: { shape: 'arch', paper: '#D4AF37' },
    background: emerald,
    overlay: crescent,
    art: [{ word: 'Minal Aidin wal Faizin', font: 'Cinzel Decorative', look: 'foil', color: '#F2D27A', outline: '#8A6A1F', at: 'foot', size: 0.065 }] }),
  artStyle({ id: 'balon-ultah', label: 'Balon Ultah', category: 'musiman', paper: '#FDF4FF', ink: '#581C87', muted: '#A21CAF', photoRadius: 14,
    photoBorder: ['#FFFFFF', 0.01],
    background: party,
    art: [{ word: 'HAPPY BDAY!', font: 'Bagel Fat One', look: 'foil', color: '#F0ABFC', outline: '#A21CAF', at: 'foot', size: 0.11 }] }),
];
