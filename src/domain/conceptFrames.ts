/**
 * Concept frames: the whole strip is one object (a cinema ticket, a receipt, a boarding pass, a magazine
 * cover, a cork board, a film negative, a library card, a vintage collage). Structure is drawn at the
 * edges and in the title band (StyleDef.footer), because the photos cover the middle in every layout.
 */
import type { StyleDef } from './styles';
import { dot, fill, seeded, unit, type Paint } from './paint';
import { artStyle } from './stickerFrames';

type C = CanvasRenderingContext2D;

// ---------- textures and parts ----------

/** Aged paper: speckles, fibres and a few soft stains. */
const paperTexture =
  (base: string, seed = 3): Paint =>
  (c, w, h) => {
    fill(c, base, w, h);
    const u = unit(w);
    const rnd = seeded(seed);
    for (let i = 0; i < Math.max(3, (w * h) / (u * u * 0.25)); i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = u * (0.1 + rnd() * 0.25);
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(120, 80, 30, 0.12)');
      g.addColorStop(1, 'rgba(120, 80, 30, 0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    for (let i = 0; i < (w * h) / 900; i++) {
      c.fillStyle = rnd() > 0.5 ? 'rgba(60, 40, 15, 0.1)' : 'rgba(255, 255, 255, 0.25)';
      dot(c, rnd() * w, rnd() * h, rnd() * 1.4 + 0.3);
    }
  };

/** Path with torn, jagged edges around a w x h rectangle centered on the origin. */
function tornPath(c: C, pw: number, ph: number, rnd: () => number) {
  const step = Math.max(6, Math.min(pw, ph) / 14);
  const j = step * 0.45;
  c.beginPath();
  c.moveTo(-pw / 2, -ph / 2);
  for (let x = -pw / 2; x < pw / 2; x += step) c.lineTo(x, -ph / 2 + (rnd() - 0.5) * j);
  for (let y = -ph / 2; y < ph / 2; y += step) c.lineTo(pw / 2 + (rnd() - 0.5) * j, y);
  for (let x = pw / 2; x > -pw / 2; x -= step) c.lineTo(x, ph / 2 + (rnd() - 0.5) * j);
  for (let y = ph / 2; y > -ph / 2; y -= step) c.lineTo(-pw / 2 + (rnd() - 0.5) * j, y);
  c.closePath();
}

/** A torn scrap of old newspaper: headline in a serif, columns of grey text lines. */
function newsScrap(c: C, x: number, y: number, pw: number, ph: number, rot: number, rnd: () => number, headline: string) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.shadowColor = 'rgba(0, 0, 0, 0.25)';
  c.shadowBlur = 8;
  c.shadowOffsetY = 3;
  c.fillStyle = '#EDE6D6';
  tornPath(c, pw, ph, rnd);
  c.fill();
  c.restore();
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  tornPath(c, pw, ph, rnd);
  c.clip();
  const m = pw * 0.07;
  c.fillStyle = '#3F3A33';
  c.font = `700 ${Math.round(ph * 0.11)}px Georgia, "Times New Roman", serif`;
  c.textBaseline = 'top';
  c.fillText(headline, -pw / 2 + m, -ph / 2 + m, pw - m * 2);
  const cols = pw > ph ? 3 : 2;
  const cw = (pw - m * (cols + 1)) / cols;
  c.fillStyle = 'rgba(63, 58, 51, 0.45)';
  for (let k = 0; k < cols; k++) {
    for (let ly = -ph / 2 + m + ph * 0.17; ly < ph / 2 - m; ly += ph * 0.045) {
      const lw = cw * (rnd() > 0.85 ? 0.55 : 0.9 + rnd() * 0.1);
      c.fillRect(-pw / 2 + m + k * (cw + m), ly, lw, Math.max(1.5, ph * 0.016));
    }
  }
  c.restore();
}

function barcode(c: C, x: number, y: number, bw: number, bh: number, color: string) {
  const rnd = seeded(7);
  c.fillStyle = color;
  for (let px = 0; px < bw; ) {
    const lw = 1 + Math.floor(rnd() * 3) * (bw / 120);
    if (rnd() > 0.35) c.fillRect(x + px, y, lw, bh);
    px += lw + bw / 160;
  }
}

/** Dashed tear line across the strip with a notch on each edge, at height y. */
function perforation(c: C, w: number, y: number, color: string, notch: string, u: number) {
  c.strokeStyle = color;
  c.lineWidth = Math.max(2, u * 0.004);
  c.setLineDash([u * 0.016, u * 0.012]);
  c.beginPath();
  c.moveTo(u * 0.04, y);
  c.lineTo(w - u * 0.04, y);
  c.stroke();
  c.setLineDash([]);
  c.fillStyle = notch;
  dot(c, 0, y, u * 0.028);
  dot(c, w, y, u * 0.028);
}

const bandTop = (w: number, h: number, footer: number) => h - unit(w) * footer;

// ---------- backgrounds ----------

const HEADLINES = ['KABAR GEMBIRA', 'EDISI KENANGAN', 'BERITA HARI INI', 'SURAT KABAR', 'CATATAN LAMA', 'HARIAN RINDU'];

const collage: Paint = (c, w, h) => {
  paperTexture('#E3D5BA', 11)(c, w, h);
  const u = unit(w);
  const rnd = seeded(19);
  for (let y = u * 0.2, i = 0; y < h - u * 0.2; y += u * 0.42, i++) {
    const left = i % 2 === 0;
    newsScrap(c, left ? u * 0.02 : w - u * 0.02, y, u * 0.3, u * 0.36, (rnd() - 0.5) * 0.3, rnd, HEADLINES[i % HEADLINES.length]);
  }
};

/** Torn newspaper laid over the photo corners at the top and bottom, like Casual collage strips. */
const collageCover: Paint = (c, w, h) => {
  const u = unit(w);
  const rnd = seeded(47);
  newsScrap(c, u * 0.2, u * 0.07, u * 0.5, u * 0.24, -0.12, rnd, HEADLINES[0]);
  newsScrap(c, w - u * 0.18, u * 0.09, u * 0.46, u * 0.28, 0.1, rnd, HEADLINES[3]);
  newsScrap(c, w - u * 0.2, h - u * 0.12, u * 0.5, u * 0.26, -0.07, rnd, HEADLINES[1]);
};

const cinemaTicket: Paint = (c, w, h) => {
  fill(c, '#9F1239', w, h);
  const u = unit(w);
  const m = u * 0.016;
  c.fillStyle = '#FFF4E0';
  c.beginPath();
  c.roundRect(m, m, w - m * 2, h - m * 2, u * 0.02);
  c.fill();
  c.fillStyle = '#9F1239';
  for (let y = u * 0.09; y < h - u * 0.05; y += u * 0.11) {
    dot(c, m, y, u * 0.014);
    dot(c, w - m, y, u * 0.014);
  }
  c.strokeStyle = 'rgba(159, 18, 57, 0.5)';
  c.lineWidth = 2;
  c.setLineDash([u * 0.012, u * 0.01]);
  c.strokeRect(m + u * 0.016, m + u * 0.016, w - (m + u * 0.016) * 2, h - (m + u * 0.016) * 2);
  c.setLineDash([]);
};

const receipt: Paint = (c, w, h) => {
  fill(c, '#D6D3D1', w, h);
  const u = unit(w);
  const t = u * 0.02;
  c.fillStyle = '#FFFFFF';
  c.beginPath();
  c.moveTo(0, t);
  for (let x = 0; x <= w; x += t * 2) {
    c.lineTo(x + t, 0);
    c.lineTo(x + t * 2, t);
  }
  c.lineTo(w, h - t);
  for (let x = w; x >= 0; x -= t * 2) {
    c.lineTo(x - t, h);
    c.lineTo(x - t * 2, h - t);
  }
  c.closePath();
  c.fill();
  c.fillStyle = 'rgba(0, 0, 0, 0.025)';
  for (let y = t; y < h; y += 6) c.fillRect(0, y, w, 2);
};

const boardingPass: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#FFFFFF');
  g.addColorStop(1, '#EFF6FF');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const u = unit(w);
  c.fillStyle = '#1E3A8A';
  c.fillRect(0, 0, u * 0.022, h);
  c.fillRect(w - u * 0.022, 0, u * 0.022, h);
  c.fillStyle = '#EF4444';
  c.fillRect(u * 0.026, 0, u * 0.006, h);
  c.fillRect(w - u * 0.032, 0, u * 0.006, h);
  // faint dotted world map feel
  c.fillStyle = 'rgba(30, 58, 138, 0.08)';
  const rnd = seeded(29);
  for (let y = 0; y < h; y += u * 0.02) for (let x = u * 0.04; x < w - u * 0.04; x += u * 0.02) if (Math.sin(x * 0.01 + Math.sin(y * 0.007) * 2) > 0.3 && rnd() > 0.2) dot(c, x, y, u * 0.004);
};

const magazine: Paint = (c, w, h) => {
  fill(c, '#BE123C', w, h);
  const u = unit(w);
  const g = c.createRadialGradient(w / 2, h * 0.2, 0, w / 2, h * 0.2, Math.max(w, h));
  g.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  g.addColorStop(1, 'rgba(0, 0, 0, 0.15)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(255, 255, 255, 0.8)';
  c.lineWidth = Math.max(2, u * 0.004);
  c.strokeRect(u * 0.018, u * 0.018, w - u * 0.036, h - u * 0.036);
};

const cork: Paint = (c, w, h) => {
  fill(c, '#C8995B', w, h);
  const u = unit(w);
  const rnd = seeded(61);
  for (let i = 0; i < (w * h) / 220; i++) {
    c.fillStyle = rnd() > 0.5 ? 'rgba(90, 55, 20, 0.28)' : 'rgba(255, 230, 190, 0.3)';
    dot(c, rnd() * w, rnd() * h, rnd() * 2 + 0.5);
  }
  const fw = u * 0.022;
  c.fillStyle = '#6B3F17';
  c.fillRect(0, 0, w, fw);
  c.fillRect(0, h - fw, w, fw);
  c.fillRect(0, 0, fw, h);
  c.fillRect(w - fw, 0, fw, h);
  c.fillStyle = 'rgba(255, 255, 255, 0.12)';
  c.fillRect(0, 0, w, fw * 0.3);
  c.fillRect(0, 0, fw * 0.3, h);
};

const filmNegative: Paint = (c, w, h) => {
  fill(c, '#24160B', w, h);
  const u = unit(w);
  const g = c.createLinearGradient(0, 0, w, 0);
  g.addColorStop(0, 'rgba(234, 88, 12, 0.25)');
  g.addColorStop(0.5, 'rgba(234, 88, 12, 0)');
  g.addColorStop(1, 'rgba(234, 88, 12, 0.25)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#F5E6C8';
  const hw = u * 0.016;
  const hh = u * 0.024;
  for (let y = u * 0.02; y < h - hh; y += u * 0.048) {
    for (const x of [u * 0.012, w - u * 0.012 - hw]) {
      c.beginPath();
      c.roundRect(x, y, hw, hh, hw * 0.25);
      c.fill();
    }
  }
};

const chrome: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, w * 0.6, h);
  g.addColorStop(0, '#FBCFE8');
  g.addColorStop(0.3, '#DDD6FE');
  g.addColorStop(0.6, '#BAE6FD');
  g.addColorStop(0.85, '#CCFBF1');
  g.addColorStop(1, '#E9D5FF');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const u = unit(w);
  const rnd = seeded(13);
  for (let i = 0; i < Math.max(4, h / (u * 0.3)); i++) {
    const x = rnd() * w;
    const y = rnd() * h;
    const r = u * (0.12 + rnd() * 0.2);
    const n = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    n.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
    n.addColorStop(0.6, 'rgba(255, 255, 255, 0.12)');
    n.addColorStop(1, 'rgba(255, 255, 255, 0)');
    c.fillStyle = n;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let x = 0; x < w; x += u * 0.05) {
    c.moveTo(x, 0);
    c.lineTo(x, h);
  }
  for (let y = 0; y < h; y += u * 0.05) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
};

const libraryCard: Paint = (c, w, h) => {
  paperTexture('#FBF3E0', 5)(c, w, h);
  const u = unit(w);
  c.strokeStyle = 'rgba(59, 130, 246, 0.25)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let y = u * 0.06; y < h; y += u * 0.045) {
    c.moveTo(0, y);
    c.lineTo(w, y);
  }
  c.stroke();
  c.strokeStyle = 'rgba(220, 38, 38, 0.55)';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(u * 0.03, 0);
  c.lineTo(u * 0.03, h);
  c.moveTo(w - u * 0.03, 0);
  c.lineTo(w - u * 0.03, h);
  c.moveTo(0, u * 0.022);
  c.lineTo(w, u * 0.022);
  c.moveTo(0, u * 0.03);
  c.lineTo(w, u * 0.03);
  c.stroke();
};

const concert: Paint = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#1E0B3A');
  g.addColorStop(0.6, '#4A0D5E');
  g.addColorStop(1, '#2A0B3F');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  const u = unit(w);
  // stage beams from the top corners
  for (const [x0, col] of [[0, 'rgba(244, 114, 182, 0.22)'], [w, 'rgba(56, 189, 248, 0.2)'], [w / 2, 'rgba(253, 224, 71, 0.14)']] as const) {
    for (let i = 0; i < 3; i++) {
      const a = Math.PI / 2 + (x0 === 0 ? -0.5 : x0 === w ? 0.5 : 0) + (i - 1) * 0.28;
      const len = h * 1.1;
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(x0, -u * 0.02);
      c.lineTo(x0 + Math.cos(a - 0.05) * len, Math.sin(a - 0.05) * len);
      c.lineTo(x0 + Math.cos(a + 0.05) * len, Math.sin(a + 0.05) * len);
      c.closePath();
      c.fill();
    }
  }
  const rnd = seeded(83);
  for (let i = 0; i < (w * h) / 3000; i++) {
    c.fillStyle = ['#F472B6', '#38BDF8', '#FDE047', '#A3E635'][i % 4];
    c.globalAlpha = 0.5;
    dot(c, rnd() * w, rnd() * h, rnd() * 2.2 + 0.6);
  }
  c.globalAlpha = 1;
};

const passport: Paint = (c, w, h) => {
  fill(c, '#E7F2EA', w, h);
  const u = unit(w);
  c.strokeStyle = 'rgba(21, 128, 61, 0.16)';
  c.lineWidth = 1.2;
  for (let k = 0; k < h; k += u * 0.03) {
    c.beginPath();
    for (let x = 0; x <= w; x += 6) {
      const y = k + Math.sin(x * 0.02 + k * 0.05) * u * 0.02 + Math.sin(x * 0.05) * u * 0.006;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.fillStyle = '#14532D';
  c.fillRect(0, 0, w, u * 0.012);
  c.fillRect(0, h - u * 0.012, w, u * 0.012);
};

const goldLines = (c: C, w: number, h: number, color: string, u: number) => {
  c.strokeStyle = color;
  c.lineWidth = Math.max(2, u * 0.004);
  c.strokeRect(u * 0.014, u * 0.014, w - u * 0.028, h - u * 0.028);
  c.lineWidth = Math.max(1, u * 0.0015);
  c.strokeRect(u * 0.024, u * 0.024, w - u * 0.048, h - u * 0.048);
};

const gallery: Paint = (c, w, h) => {
  fill(c, '#2B2622', w, h);
  const u = unit(w);
  c.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let x = 0; x < w; x += u * 0.06) c.fillRect(x, 0, u * 0.03, h);
  const g = c.createRadialGradient(w / 2, -h * 0.05, 0, w / 2, -h * 0.05, h * 0.9);
  g.addColorStop(0, 'rgba(255, 220, 160, 0.22)');
  g.addColorStop(1, 'rgba(255, 220, 160, 0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};

const airmail: Paint = (c, w, h) => {
  paperTexture('#FAF3E3', 17)(c, w, h);
  const u = unit(w);
  const b = u * 0.022;
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.rect(b, b, w - b * 2, h - b * 2);
  c.clip('evenodd');
  const step = u * 0.05;
  for (let i = -h; i < w + h; i += step) {
    c.fillStyle = Math.round(i / step) % 2 ? '#DC2626' : '#1D4ED8';
    c.beginPath();
    c.moveTo(i, 0);
    c.lineTo(i + step * 0.5, 0);
    c.lineTo(i + step * 0.5 - h, h);
    c.lineTo(i - h, h);
    c.closePath();
    c.fill();
  }
  c.restore();
};

const xmasCard: Paint = (c, w, h) => {
  fill(c, '#14532D', w, h);
  const u = unit(w);
  const rnd = seeded(101);
  c.fillStyle = 'rgba(255, 255, 255, 0.7)';
  for (let i = 0; i < (w * h) / 2600; i++) dot(c, rnd() * w, rnd() * h, rnd() * 2 + 0.6);
  goldLines(c, w, h, '#E9C46A', u);
};

const thrEnvelope: Paint = (c, w, h) => {
  fill(c, '#166534', w, h);
  const u = unit(w);
  const s = u * 0.07;
  c.strokeStyle = 'rgba(233, 196, 106, 0.28)';
  c.lineWidth = 1.5;
  c.beginPath();
  for (let k = -h; k < w + h; k += s) {
    c.moveTo(k, 0);
    c.lineTo(k + h, h);
    c.moveTo(k, 0);
    c.lineTo(k - h, h);
  }
  c.stroke();
  // envelope flap
  c.fillStyle = '#15803D';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(w, 0);
  c.lineTo(w / 2, Math.min(h * 0.3, u * 0.5));
  c.closePath();
  c.fill();
  c.strokeStyle = '#E9C46A';
  c.lineWidth = Math.max(2, u * 0.004);
  c.stroke();
  goldLines(c, w, h, '#E9C46A', u);
};

const partyInvite: Paint = (c, w, h) => {
  fill(c, '#FFE4EF', w, h);
  const u = unit(w);
  const rnd = seeded(57);
  const pal = ['#F472B6', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA'];
  for (let i = 0; i < (w * h) / 1500; i++) {
    c.save();
    c.translate(rnd() * w, rnd() * h);
    c.rotate(rnd() * Math.PI);
    c.fillStyle = pal[i % pal.length];
    if (i % 3) c.fillRect(-u * 0.008, -u * 0.003, u * 0.016, u * 0.006);
    else dot(c, 0, 0, u * 0.005);
    c.restore();
  }
};

/** Triangle flag garland across the top, laid over the first photo. */
const bunting: Paint = (c, w, h) => {
  const u = unit(w);
  const pal = ['#F472B6', '#60A5FA', '#FBBF24', '#34D399', '#A78BFA'];
  const sag = u * 0.05;
  const y = (x: number) => u * 0.015 + Math.sin((x / w) * Math.PI) * sag;
  c.strokeStyle = '#7C2D12';
  c.lineWidth = Math.max(2, u * 0.004);
  c.beginPath();
  for (let x = 0; x <= w; x += 8) (x ? c.lineTo(x, y(x)) : c.moveTo(x, y(x)));
  c.stroke();
  const fw = u * 0.07;
  for (let i = 0, x = fw * 0.3; x < w - fw * 0.5; x += fw * 1.15, i++) {
    c.fillStyle = pal[i % pal.length];
    c.beginPath();
    c.moveTo(x, y(x));
    c.lineTo(x + fw, y(x + fw));
    c.lineTo(x + fw / 2, y(x + fw / 2) + fw * 1.05);
    c.closePath();
    c.fill();
  }
};

/** Red wax seal with an embossed heart, at the right of the title band. */
const waxSeal =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const cx = w - u * 0.14;
    const cy = h - (footer * u) / 2;
    const r = u * 0.065;
    const rnd = seeded(5);
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.3)';
    c.shadowBlur = u * 0.015;
    c.shadowOffsetY = u * 0.006;
    c.fillStyle = '#B91C1C';
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const rr = r * (0.92 + rnd() * 0.12);
      if (i) c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      else c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    c.fill();
    c.restore();
    c.strokeStyle = '#7F1D1D';
    c.lineWidth = Math.max(1.5, u * 0.004);
    c.beginPath();
    c.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#7F1D1D';
    c.beginPath();
    const s2 = r * 0.4;
    c.moveTo(cx, cy + s2 * 0.8);
    c.bezierCurveTo(cx - s2 * 1.2, cy, cx - s2 * 0.6, cy - s2 * 1.1, cx, cy - s2 * 0.4);
    c.bezierCurveTo(cx + s2 * 0.6, cy - s2 * 1.1, cx + s2 * 1.2, cy, cx, cy + s2 * 0.8);
    c.fill();
  };

// ---------- overlays in the title band ----------

const ticketStub =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    perforation(c, w, bandTop(w, h, footer), 'rgba(159, 18, 57, 0.7)', '#9F1239', u);
  };

const receiptLines =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const top = bandTop(w, h, footer);
    c.strokeStyle = '#111827';
    c.lineWidth = Math.max(1.5, u * 0.003);
    c.setLineDash([u * 0.01, u * 0.008]);
    c.beginPath();
    for (const y of [top + u * 0.012, top + footer * u * 0.62]) {
      c.moveTo(u * 0.06, y);
      c.lineTo(w - u * 0.06, y);
    }
    c.stroke();
    c.setLineDash([]);
    barcode(c, w / 2 - u * 0.2, h - u * 0.085, u * 0.4, u * 0.045, '#111827');
  };

const passStub =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    perforation(c, w, bandTop(w, h, footer), 'rgba(30, 58, 138, 0.6)', '#1E3A8A', u);
    barcode(c, w - u * 0.32, h - u * 0.08, u * 0.26, u * 0.05, '#0F172A');
  };

const coverBarcode: Paint = (c, w, h) => {
  const u = unit(w);
  c.fillStyle = '#FFFFFF';
  c.fillRect(w - u * 0.24, h - u * 0.12, u * 0.19, u * 0.085);
  barcode(c, w - u * 0.23, h - u * 0.11, u * 0.17, u * 0.05, '#111111');
};

const cardTable =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    const top = bandTop(w, h, footer);
    c.strokeStyle = 'rgba(185, 28, 28, 0.7)';
    c.lineWidth = 2;
    c.strokeRect(u * 0.05, top + u * 0.01, w - u * 0.1, footer * u - u * 0.04);
    c.beginPath();
    c.moveTo(u * 0.05, top + u * 0.075);
    c.lineTo(w - u * 0.05, top + u * 0.075);
    c.stroke();
  };

// ---------- styles ----------

const F_TICKET = 0.26;
const F_RECEIPT = 0.4;
const F_PASS = 0.3;
const F_CARD = 0.34;
const F_CONCERT = 0.26;

const concertStub =
  (footer: number): Paint =>
  (c, w, h) => {
    const u = unit(w);
    perforation(c, w, bandTop(w, h, footer), 'rgba(253, 224, 71, 0.7)', '#1E0B3A', u);
    c.fillStyle = '#FFFFFF';
    c.fillRect(w - u * 0.27, h - u * 0.13, u * 0.2, u * 0.08);
    barcode(c, w - u * 0.26, h - u * 0.12, u * 0.18, u * 0.06, '#1E0B3A');
  };

export const conceptStyles: StyleDef[] = [
  artStyle({ id: 'kenangan', label: 'Kenangan', category: 'vintage', paper: '#E3D5BA', ink: '#2B1D0E', muted: '#6B4A1E', photoRadius: 2, footer: 0.24,
    background: collage,
    cover: collageCover,
    art: [
      { src: 'film', at: 'tl', size: 0.32, dx: -0.06, dy: 0.1, rot: -28, bare: true },
      { src: 'stamp-postmark', at: 'tr', size: 0.22, dx: 0.02, dy: 0.16, rot: 10, bare: true },
      { src: 'clapper', at: 'l', y: 0.3, size: 0.26, dx: -0.03, rot: -14, bare: true },
      { src: 'leaf-sprig', at: 'r', y: 0.38, size: 0.28, dx: -0.04, rot: 14, bare: true },
      { src: 'retro-cam', at: 'l', y: 0.56, size: 0.28, dx: -0.04, rot: 10, bare: true },
      { src: 'polaroid-cam', at: 'r', y: 0.7, size: 0.24, dx: -0.03, rot: -8, bare: true },
      { src: 'compass', at: 'bl', size: 0.32, dx: -0.05, dy: 0.05, rot: 0, bare: true },
      { word: 'Kenangan tak\npernah pudar.', font: 'Special Elite', look: 'label', bg: '#F3E9D6', color: '#2B1D0E', outline: '#8B6B43', at: 'foot', size: 0.048, dx: 0.04, rot: -1.5 },
    ] }),
  artStyle({ id: 'bioskop', label: 'Tiket Bioskop', category: 'vintage', paper: '#FFF4E0', ink: '#4C0519', muted: '#9F1239', photoRadius: 4, footer: F_TICKET,
    background: cinemaTicket,
    overlay: ticketStub(F_TICKET),
    art: [
      { src: 'clapper', at: 'tr', size: 0.17, dx: -0.03, dy: -0.03, rot: 14 },
      { shape: 'star', color: '#FDE047', outline: '#4C0519', at: 'l', y: 0.42, size: 0.1, dx: -0.02 },
      { word: 'ADMIT\nONE', font: 'Rye', look: 'stamp', color: '#BE123C', outline: '#BE123C', at: 'r', y: 0.62, size: 0.045, dx: 0.0, rot: 10 },
      { word: 'NOW SHOWING', font: 'Bungee Shade', look: 'flat', color: '#9F1239', outline: '#4C0519', at: 'foot', size: 0.07, dy: -0.03 },
      { word: 'STUDIO 1 · BARIS A · KURSI 07', font: 'Special Elite', look: 'flat', color: '#4C0519', outline: '#4C0519', at: 'foot', size: 0.03, dy: 0.06 },
    ] }),
  artStyle({ id: 'struk', label: 'Struk Belanja', category: 'casual', paper: '#FFFFFF', ink: '#111827', muted: '#4B5563', photoRadius: 0, footer: F_RECEIPT,
    background: receipt,
    overlay: receiptLines(F_RECEIPT),
    art: [
      { word: 'SENYUM ........ 1x\nTAWA .......... 2x\nPELUK ......... 3x', font: 'Special Elite', look: 'flat', color: '#111827', outline: '#111827', at: 'foot', size: 0.034, dy: -0.085 },
      { word: 'TOTAL: BAHAGIA', font: 'Special Elite', look: 'flat', color: '#111827', outline: '#111827', at: 'foot', size: 0.05, dy: 0.035 },
      { word: 'LUNAS', font: 'Rye', look: 'stamp', color: '#DC2626', outline: '#DC2626', at: 'r', y: 0.5, size: 0.05, dx: 0.02, rot: -14 },
      { shape: 'smiley', color: '#FDE047', at: 'tl', size: 0.12, dx: 0.0, dy: 0.0 },
    ] }),
  artStyle({ id: 'boarding-pass', label: 'Boarding Pass', category: 'casual', paper: '#FFFFFF', ink: '#0F172A', muted: '#1D4ED8', photoRadius: 8, footer: F_PASS,
    background: boardingPass,
    overlay: passStub(F_PASS),
    art: [
      { src: 'earth-smile', at: 'tr', size: 0.17, dx: -0.03, dy: -0.03 },
      { src: 'stamp-postmark', at: 'l', y: 0.55, size: 0.16, dx: -0.02, rot: -12 },
      { shape: 'heart', color: '#F87171', at: 'r', y: 0.4, size: 0.1, dx: -0.02, rot: 12 },
      { word: 'BOARDING PASS', font: 'Righteous', look: 'flat', color: '#1E3A8A', outline: '#1E3A8A', at: 'foot', size: 0.055, dx: -0.1, dy: -0.07 },
      { word: 'DARI: KAMU   KE: AKU', font: 'Special Elite', look: 'flat', color: '#0F172A', outline: '#0F172A', at: 'foot', size: 0.036, dx: -0.1, dy: 0.0 },
      { word: 'GATE 07 · KURSI 2A · KELAS RINDU', font: 'Special Elite', look: 'flat', color: '#1D4ED8', outline: '#1D4ED8', at: 'foot', size: 0.024, dx: -0.1, dy: 0.07 },
    ] }),
  artStyle({ id: 'majalah', label: 'Sampul Majalah', category: 'elegan', paper: '#BE123C', ink: '#FFFFFF', muted: '#FFE4E6', photoRadius: 0, footer: 0.16,
    background: magazine,
    overlay: coverBarcode,
    art: [
      { word: 'OUR.MAG', font: 'Abril Fatface', look: 'masthead', color: '#FFFFFF', outline: '#FFFFFF', at: 't', size: 0.15, dy: 0.0 },
      { word: 'EDISI\nSPESIAL', font: 'Bungee', look: 'masthead', color: '#FDE047', outline: '#FDE047', at: 'l', y: 0.42, size: 0.045, dx: 0.04, rot: 0 },
      { word: '10 POSE\nTERBAIK!', font: 'Bungee', look: 'masthead', color: '#FFFFFF', outline: '#FFFFFF', at: 'r', y: 0.66, size: 0.045, dx: 0.04, rot: 0 },
      { shape: 'burst', color: '#FDE047', outline: '#1F1B16', at: 'tr', size: 0.15, dx: 0.04, dy: 0.12 },
      { word: 'BARU!', font: 'Bagel Fat One', look: 'flat', color: '#BE123C', outline: '#BE123C', at: 'tr', size: 0.04, dx: 0.06, dy: 0.185, rot: 12 },
      { word: 'No. 07 · Rp 25.000', font: 'Special Elite', look: 'flat', color: '#FFE4E6', outline: '#FFE4E6', at: 'foot', size: 0.032, dx: -0.12 },
    ] }),
  artStyle({ id: 'papan-gabus', label: 'Papan Gabus', category: 'casual', paper: '#C8995B', ink: '#1F1208', muted: '#3B2208', photoRadius: 2, footer: 0.2,
    background: cork,
    art: [
      { word: '      ', font: 'Special Elite', look: 'tape', bg: '#FDE68A', color: '#000000', outline: '#000000', at: 'tl', size: 0.07, dx: 0.0, dy: 0.0, rot: -35 },
      { word: '      ', font: 'Special Elite', look: 'tape', bg: '#BFDBFE', color: '#000000', outline: '#000000', at: 'tr', size: 0.07, dx: 0.0, dy: 0.0, rot: 35 },
      { shape: 'pin', color: '#EF4444', outline: '#7F1D1D', at: 'l', y: 0.36, size: 0.06, dx: 0.0 },
      { word: 'jangan\nlupa\nsenyum :)', font: 'Permanent Marker', look: 'note', bg: '#FEF08A', color: '#1F1B16', outline: '#1F1B16', at: 'l', y: 0.42, size: 0.04, dx: -0.01, rot: -6 },
      { shape: 'pin', color: '#3B82F6', outline: '#1E3A8A', at: 'r', y: 0.66, size: 0.06, dx: 0.04 },
      { word: 'best\nday!', font: 'Permanent Marker', look: 'note', bg: '#FBCFE8', color: '#1F1B16', outline: '#1F1B16', at: 'r', y: 0.72, size: 0.045, dx: -0.01, rot: 7 },
      { word: 'momen kecil kita', font: 'Permanent Marker', look: 'note', bg: '#FFFFFF', color: '#1F1B16', outline: '#1F1B16', at: 'foot', size: 0.05, rot: -2 },
      { shape: 'pin', color: '#22C55E', outline: '#14532D', at: 'foot', size: 0.05, dy: -0.07 },
    ] }),
  artStyle({ id: 'negatif-film', label: 'Negatif Film', category: 'vintage', paper: '#24160B', ink: '#FDF6E3', muted: '#F59E0B', photoRadius: 0, footer: 0.14,
    background: filmNegative,
    art: [
      { word: 'SAFETY FILM 400   ▸ 24A', font: 'Special Elite', look: 'flat', color: '#F59E0B', outline: '#F59E0B', at: 'foot', size: 0.034 },
      { shape: 'spark', color: '#FDE68A', outline: '#24160B', at: 'tr', size: 0.09, dx: 0.02, dy: 0.0 },
    ] }),
  artStyle({ id: 'y2k', label: 'Y2K', category: 'casual', paper: '#E9D5FF', ink: '#3B0764', muted: '#6B21A8', photoRadius: 14, footer: 0.2,
    background: chrome,
    art: [
      { src: 'butterfly-blue', at: 'tr', size: 0.18, dx: -0.03, dy: -0.03, rot: 12 },
      { shape: 'spark', color: '#FFFFFF', outline: '#7C3AED', at: 'l', y: 0.3, size: 0.1, dx: -0.02 },
      { shape: 'heart', color: '#F0ABFC', outline: '#581C87', at: 'r', y: 0.5, size: 0.09, dx: -0.02, rot: 8 },
      { src: 'heart-cute', at: 'l', y: 0.68, size: 0.14, dx: -0.03, rot: -10 },
      { shape: 'star', color: '#E5E7EB', outline: '#6B21A8', at: 'r', y: 0.82, size: 0.09, dx: 0.0 },
      { word: 'Y2K BABY', font: 'Rubik Bubbles', look: 'retro', color: '#F0ABFC', outline: '#581C87', at: 'foot', size: 0.085 },
    ] }),
  artStyle({ id: 'kartu-pustaka', label: 'Kartu Pustaka', category: 'vintage', paper: '#FBF3E0', ink: '#1E293B', muted: '#B91C1C', photoRadius: 0, footer: F_CARD,
    background: libraryCard,
    overlay: cardTable(F_CARD),
    art: [
      { src: 'paperclips', at: 'tr', size: 0.16, dx: 0.02, dy: -0.04, rot: 20 },
      { word: 'PERPUSTAKAAN KENANGAN', font: 'Special Elite', look: 'flat', color: '#B91C1C', outline: '#B91C1C', at: 'foot', size: 0.034, dy: -0.12 },
      { word: 'Peminjam : kita berdua\nTanggal  : hari ini\nKembali  : selamanya', font: 'Special Elite', look: 'flat', color: '#1E3A8A', outline: '#1E3A8A', at: 'foot', size: 0.033, dy: 0.04 },
      { word: 'DIPINJAM', font: 'Rye', look: 'stamp', color: '#B91C1C', outline: '#B91C1C', at: 'r', y: 0.45, size: 0.05, dx: 0.02, rot: -14 },
    ] }),
  artStyle({ id: 'tiket-konser', label: 'Tiket Konser', category: 'casual', paper: '#2A0B3F', ink: '#FFFFFF', muted: '#FDE047', photoRadius: 8, footer: F_CONCERT,
    background: concert,
    overlay: concertStub(F_CONCERT),
    art: [
      { src: 'music-note', at: 'tl', size: 0.13, dx: 0.0, dy: 0.0, rot: -12 },
      { shape: 'spark', color: '#FDE047', outline: '#1E0B3A', at: 'r', y: 0.34, size: 0.1, dx: -0.02 },
      { shape: 'heart', color: '#F472B6', outline: '#1E0B3A', at: 'l', y: 0.62, size: 0.1, dx: -0.02, rot: -12 },
      { word: 'LIVE TOUR', font: 'Monoton', look: 'masthead', color: '#F9A8D4', outline: '#F9A8D4', at: 'foot', size: 0.085, dx: -0.08, dy: -0.04 },
      { word: 'KITA BERDUA · GATE B · ROW 2', font: 'Special Elite', look: 'flat', color: '#FDE047', outline: '#FDE047', at: 'foot', size: 0.03, dx: -0.08, dy: 0.07 },
    ] }),
  artStyle({ id: 'paspor', label: 'Paspor Rindu', category: 'casual', paper: '#E7F2EA', ink: '#14301F', muted: '#166534', photoRadius: 4, footer: 0.2,
    background: passport,
    art: [
      { word: 'TIBA\n24 DES', font: 'Rye', look: 'stamp', color: '#7C3AED', outline: '#7C3AED', at: 'r', y: 0.3, size: 0.045, dx: 0.02, rot: -14 },
      { word: 'BERANGKAT\nRINDU', font: 'Special Elite', look: 'stamp', color: '#15803D', outline: '#15803D', at: 'l', y: 0.58, size: 0.04, dx: 0.02, rot: 10 },
      { word: 'PULANG\nKE KAMU', font: 'Rye', look: 'stamp', color: '#DC2626', outline: '#DC2626', at: 'r', y: 0.8, size: 0.04, dx: 0.03, rot: 8 },
      { src: 'earth-smile', at: 'tl', size: 0.14, dx: 0.0, dy: 0.0 },
      { word: 'PASPOR RINDU', font: 'Abril Fatface', look: 'flat', color: '#14532D', outline: '#14532D', at: 'foot', size: 0.065 },
    ] }),
  artStyle({ id: 'galeri', label: 'Galeri Seni', category: 'elegan', paper: '#2B2622', ink: '#F5EFE0', muted: '#E9C46A', photoRadius: 0, footer: 0.2, photoBorder: ['#C9A227', 0.016],
    background: gallery,
    art: [
      { word: 'Karya Kita · 2026', font: 'Abril Fatface', look: 'label', bg: '#F5EFE0', color: '#2B2622', outline: '#C9A227', at: 'foot', size: 0.058 },
    ] }),
  artStyle({ id: 'surat-cinta', label: 'Surat Cinta', category: 'vintage', paper: '#FAF3E3', ink: '#2B1D0E', muted: '#9F1239', photoRadius: 2, footer: 0.2,
    background: airmail,
    overlay: waxSeal(0.2),
    art: [
      { src: 'stamp-postmark', at: 'tr', size: 0.2, dx: 0.0, dy: 0.0, rot: 8, bare: true },
      { word: 'Untukmu, dari aku.', font: 'Special Elite', look: 'flat', color: '#2B1D0E', outline: '#2B1D0E', at: 'foot', size: 0.05, dx: -0.06 },
    ] }),
  artStyle({ id: 'kartu-natal', label: 'Kartu Natal', category: 'musiman', paper: '#14532D', ink: '#FFFFFF', muted: '#FDE68A', photoRadius: 6, footer: 0.2, photoBorder: ['#E9C46A', 0.006],
    background: xmasCard,
    art: [
      { src: 'holly', at: 'tl', size: 0.2, dx: 0.0, dy: 0.0, rot: -10 },
      { src: 'christmas-bells', at: 'tr', size: 0.18, dx: 0.0, dy: 0.0, rot: 10 },
      { src: 'ornament-bow', at: 'r', y: 0.55, size: 0.14, dx: -0.03, rot: 8 },
      { word: 'Selamat Natal', font: 'Lobster', look: 'masthead', color: '#FDE68A', outline: '#FDE68A', at: 'foot', size: 0.08 },
    ] }),
  artStyle({ id: 'amplop-thr', label: 'Amplop THR', category: 'musiman', paper: '#166534', ink: '#FFFFFF', muted: '#FDE68A', photoRadius: 6, footer: 0.24,
    background: thrEnvelope,
    art: [
      { src: 'lanterns', at: 'tl', size: 0.2, dx: 0.0, dy: 0.0, rot: 0 },
      { shape: 'star', color: '#FDE68A', outline: '#14532D', at: 'r', y: 0.5, size: 0.08, dx: -0.02 },
      { word: 'Tunjangan Hari Rindu', font: 'Lobster', look: 'masthead', color: '#FDE68A', outline: '#FDE68A', at: 'foot', size: 0.065, dy: -0.03 },
      { word: 'MOHON MAAF LAHIR & BATIN', font: 'Special Elite', look: 'flat', color: '#FFFFFF', outline: '#FFFFFF', at: 'foot', size: 0.03, dy: 0.065 },
    ] }),
  artStyle({ id: 'undangan-ultah', label: 'Undangan Ultah', category: 'musiman', paper: '#FFE4EF', ink: '#4A1020', muted: '#9D174D', photoRadius: 10, footer: 0.24,
    background: partyInvite,
    cover: bunting,
    art: [
      { src: 'balloons', at: 'r', y: 0.4, size: 0.18, dx: -0.04, rot: 8 },
      { src: 'cake-tier', at: 'l', y: 0.68, size: 0.17, dx: -0.03, rot: -6 },
      { word: 'Kamu Diundang!', font: 'Rubik Bubbles', look: 'retro', color: '#F472B6', outline: '#831843', at: 'foot', size: 0.07, dy: -0.03 },
      { word: 'PESTA ULANG TAHUN · JAM 7 MALAM', font: 'Special Elite', look: 'flat', color: '#4A1020', outline: '#4A1020', at: 'foot', size: 0.028, dy: 0.07 },
    ] }),
];

