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

// ---------- Balon Ultah: confetti streamers ----------

// ---------- Arcade: CRT screen + HUD ----------

// ---------- Grafiti: spray wall ----------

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

// ---------- Gatsby: black + gold deco ----------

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

// ---------- Imlek: red + gold clouds + lanterns ----------

// ---------- styles ----------

const F_PAMERAN = 0.17;

// ---------- Untukmu: a real night sky with the moon above the photos, real sea and a ship below ----------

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
  artStyle({ id: 'papan-kapur', label: 'Papan Kapur', category: 'casual', paper: CHALKBOARD, ink: '#F5F5F0', muted: '#FDE68A', pad: 66, gap: 32, photoRadius: 2,
    photoBorder: ['rgba(245, 245, 240, 0.8)', 0.004],
    fonts: ['Rock Salt'],
    photo: { shape: 'polaroid', tilt: 2.5, shift: 0.02, tape: 'rgba(245, 245, 240, 0.7)' },
    background: chalkboard,
    overlay: chalkOverlay,
    art: [{ word: 'pelajaran hari ini: kita', font: 'Rock Salt', look: 'chalk', bg: CHALKBOARD, color: '#F5F5F0', outline: '#F5F5F0', at: 'foot', size: 0.06 }] }),
  artStyle({ id: 'paket', label: 'Paket Kardus', category: 'casual', paper: '#C49A63', ink: '#1F1B16', muted: '#4A2E0F', pad: 66, gap: 30, photoRadius: 0,
    photo: { shape: 'polaroid', tilt: 3, shift: 0.03 },
    photoBorder: ['#FFFFFF', 0.008],
    fonts: ['Stardos Stencil'],
    background: cardboard,
    overlay: fragile,
    art: [{ word: 'ISI: KENANGAN', font: 'Stardos Stencil', look: 'stencil', color: '#1F1B16', outline: '#1F1B16', at: 'foot', size: 0.085 }] }),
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
  artStyle({ id: 'pameran', label: 'Pameran', category: 'vintage', paper: '#16423F', ink: '#F3E9D2', muted: '#D4AF37', photoRadius: 0, footer: F_PAMERAN,
    photoBorder: ['#C9A227', 0.016],
    background: museumWall,
    overlay: ropeOverlay(F_PAMERAN),
    art: [{ word: 'Karya Agung Kita', font: 'Cinzel Decorative', look: 'label', bg: '#D9B65A', color: '#3B2A0B', outline: '#8A6A1F', at: 'foot', size: 0.055 }] }),
  artStyle({ id: 'diary', label: 'Diary', category: 'casual', paper: '#FFFCF7', ink: '#3B1F2B', muted: '#BE185D', pad: 66, gap: 32, photoRadius: 0,
    photo: { shape: 'rect', tilt: 3, shift: 0.03, tape: '#F9A8D4' },
    background: dotGrid,
    overlay: doodles,
    art: [{ word: 'dear diary, hari ini seru!', font: 'Gochi Hand', look: 'highlight', bg: '#FDE68A', color: '#3B1F2B', outline: '#3B1F2B', at: 'foot', size: 0.075, rot: -2 }] }),
  artStyle({ id: 'papan-kata', label: 'Papan Kata', category: 'casual', paper: '#E9DCC0', ink: '#4A2C0F', muted: '#9A3412', photoRadius: 6,
    photoBorder: ['#FFFFFF', 0.008],
    background: gameBoard,
    art: [{ word: 'KAMU & AKU', font: 'Abril Fatface', look: 'tiles', color: '#3B2A14', outline: '#3B2A14', at: 'foot', size: 0.08 }] }),
  artStyle({ id: 'sweater-natal', label: 'Sweater Natal', category: 'musiman', paper: KNIT_RED, ink: '#FFFFFF', muted: '#FDE68A', pad: 62, gap: 30, photoRadius: 6,
    photoBorder: ['#F8FAFC', 0.01],
    photo: { shape: 'rect', tilt: 2 },
    background: sweater,
    art: [{ src: 'candy-cane', at: 'tl', size: 0.204, dx: -0.03, dy: 0.02, rot: -20, bare: true }, { src: 'gingerbread', at: 'r', y: 0.55, size: 0.253, dx: -0.07, dy: 0, rot: 12, bare: true }, { src: 'cocoa-mug', at: 'l', y: 0.84, size: 0.315, dx: -0.07, dy: 0, rot: -4, bare: true }, { word: 'SELAMAT NATAL', font: 'Anton', look: 'knit', color: '#F8FAFC', outline: '#F8FAFC', at: 'foot', size: 0.1 }] }),
  // ---------- Manis ----------
  artStyle({ id: 'kado', label: 'Kado', category: 'musiman', paper: '#CDEFE3', ink: '#064E3B', muted: '#065F46', pad: 62, gap: 30, photoRadius: 6,
    photoBorder: ['#FFFFFF', 0.01],
    photo: { shape: 'polaroid', tilt: 2.5 },
    background: wrapping,
    overlay: ribbon,
    art: [{ src: 'balloon-heart', at: 'tl', size: 0.22, dx: -0.03, dy: 0.02, rot: -8, bare: true }, { src: 'bow-yellow', at: 'r', y: 0.5, size: 0.375, dx: -0.07, dy: 0, rot: 15, bare: true }, { src: 'gift-red', at: 'l', y: 0.84, size: 0.4, dx: -0.07, dy: 0, rot: -8, bare: true }, { word: 'untukmu, sayang', font: 'Gochi Hand', look: 'tag', bg: '#FFF1D6', color: '#7F1D1D', outline: '#B45309', at: 'foot', size: 0.07 }] }),
  // ---------- Elegan ----------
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
];
