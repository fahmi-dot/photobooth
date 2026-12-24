import { useEffect, useRef, useState } from 'react';
import { drawOverlay } from '../domain/render';
import { initialState } from '../domain/session';
import { footerExtra, getStyle, loadStyleArt } from '../domain/styles';
import { drawShapedPhoto } from '../domain/photoShapes';
import { seeded } from '../domain/paint';

/** Real frames from the style registry, shown with cartoon "photos" so Home shows what a result looks like. */
const SETS: Array<Array<{ id: string; caption: string }>> = [
  [
    { id: 'boarding-pass', caption: 'weekend mood' },
    { id: 'tkp', caption: 'bestie day' },
    { id: 'diary', caption: 'haha!' },
  ],
  [
    { id: 'kenangan', caption: 'spring with you' },
    { id: 'surat-kaleng', caption: 'kita!' },
    { id: 'struk', caption: 'jalan-jalan' },
  ],
  [
    { id: 'neon-malam', caption: 'love you' },
    { id: 'papan-kata', caption: 'berdua' },
    { id: 'perangko', caption: 'dari jauh' },
  ],
];

const W = 480;
const PAD = 27;
const GAP = 16;
const CELL_H = 320;
const FOOT = 74;
const H = PAD + CELL_H * 3 + GAP * 2 + FOOT;

const SKY = [
  ['#FDE68A', '#FCA5A5'],
  ['#BFDBFE', '#C7D2FE'],
  ['#BBF7D0', '#A7F3D0'],
  ['#FBCFE8', '#DDD6FE'],
  ['#FED7AA', '#FDE68A'],
];
const SKIN = ['#F1C9A5', '#D9A77F', '#B9825C', '#F5D4B8'];
const HAIR = ['#2B1B12', '#5A3A22', '#111111', '#7A4B2A'];
const SHIRT = ['#F472B6', '#60A5FA', '#34D399', '#FBBF24', '#A78BFA', '#FB7185'];

/** One cartoon person at (cx, base) with head radius r. */
function person(c: CanvasRenderingContext2D, cx: number, base: number, r: number, rnd: () => number, tilt: number) {
  const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  c.save();
  c.translate(cx, base);
  c.rotate(tilt);
  c.fillStyle = pick(SHIRT);
  c.beginPath();
  c.ellipse(0, 0, r * 1.7, r * 1.25, 0, Math.PI, 0);
  c.fill();
  const hy = -r * 1.95;
  c.fillStyle = pick(HAIR);
  c.beginPath();
  c.arc(0, hy - r * 0.08, r * 1.08, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = pick(SKIN);
  c.beginPath();
  c.arc(0, hy + r * 0.12, r * 0.92, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#1F1B16';
  const wink = rnd() < 0.3;
  c.beginPath();
  c.arc(-r * 0.34, hy, r * 0.1, 0, Math.PI * 2);
  if (!wink) c.arc(r * 0.34, hy, r * 0.1, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#1F1B16';
  c.lineWidth = r * 0.1;
  c.lineCap = 'round';
  if (wink) {
    c.beginPath();
    c.moveTo(r * 0.22, hy);
    c.lineTo(r * 0.46, hy);
    c.stroke();
  }
  c.beginPath();
  c.arc(0, hy + r * 0.2, r * 0.42, Math.PI * 0.15, Math.PI * 0.85);
  c.stroke();
  c.fillStyle = 'rgba(244, 114, 182, 0.45)';
  c.beginPath();
  c.arc(-r * 0.55, hy + r * 0.32, r * 0.16, 0, Math.PI * 2);
  c.arc(r * 0.55, hy + r * 0.32, r * 0.16, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

export function cartoonPhoto(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  const rnd = seeded(seed);
  const [a, b] = SKY[seed % SKY.length];
  c.save();
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, a);
  g.addColorStop(1, b);
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  const two = seed % 3 !== 0;
  const r = h * (two ? 0.17 : 0.2);
  if (two) {
    person(c, x + w * 0.34, y + h, r, rnd, -0.08 - rnd() * 0.1);
    person(c, x + w * 0.67, y + h, r * 0.95, rnd, 0.08 + rnd() * 0.1);
  } else {
    person(c, x + w * 0.5, y + h, r, rnd, (rnd() - 0.5) * 0.3);
  }
  c.restore();
}

function drawStrip(canvas: HTMLCanvasElement, id: string, caption: string, seed: number) {
  const c = canvas.getContext('2d');
  if (!c) return; // no canvas (tests)
  const st = getStyle(id);
  const h = H + footerExtra(id, W);
  canvas.height = h;
  c.save();
  st.background(c, W, h);
  c.restore();
  for (let i = 0; i < 3; i++) {
    const r = { x: PAD, y: PAD + i * (CELL_H + GAP), w: W - PAD * 2, h: CELL_H };
    drawShapedPhoto(c, (cc) => cartoonPhoto(cc, r.x, r.y, r.w, r.h, seed + i), r, st.photo, i, st.photoRadius * 0.67, st.photoBorder);
  }
  c.save();
  st.decorate(c, W, h);
  c.restore();
  const edits = { ...initialState().edits, text: caption, includeDate: false, fontStyle: 'bold' as const };
  drawOverlay(c, edits, { x: PAD, y: H - FOOT + 4, width: W - PAD * 2, height: FOOT - 18 }, id);
}

export function FrameShowcase() {
  const refs = [useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null), useRef<HTMLCanvasElement>(null)];
  const [set, setSet] = useState(0);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => setSet((n) => (n + 1) % SETS.length), 4200);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    let live = true;
    setShown(false);
    const items = SETS[set];
    void Promise.all(items.map((it) => loadStyleArt(it.id))).then(() => {
      if (!live) return;
      items.forEach((it, i) => {
        const canvas = refs[i].current;
        if (canvas) drawStrip(canvas, it.id, it.caption, set * 7 + i * 3 + 1);
      });
      setShown(true);
    });
    return () => {
      live = false;
    };
    // refs are stable
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [set]);

  return (
    <div className="frame-showcase" role="img" aria-label={`Contoh hasil: frame ${SETS[set].map((it) => getStyle(it.id).label).join(', ')}`}>
      {refs.map((ref, i) => (
        <canvas key={i} ref={ref} width={W} height={H} className={`showcase-strip s${i} ${shown ? 'shown' : ''}`} />
      ))}
    </div>
  );
}
