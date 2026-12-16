import React, { useRef, useState } from 'react';
import { drawingSvg, strokePath, svgDataUrl, type Stroke } from '../domain/drawing';
import { doodleSvg } from '../domain/stickers';
import type { StickerColor } from '../domain/types';

const SIZE = 480;
const PENS: { id: StickerColor; label: string }[] = [
  { id: 'black', label: 'Hitam' },
  { id: 'white', label: 'Putih' },
  { id: 'lime', label: 'Lime' },
];
const WIDTHS = [
  { id: 6, label: 'Tipis' },
  { id: 12, label: 'Sedang' },
  { id: 20, label: 'Tebal' },
];
const PREVIEW_SEED = 9;

interface Props {
  disabled: boolean;
  onMakeSticker: (src: string) => void;
}

// Strokes are kept as points and drawn with the same hand-drawn recipe as the doodle stickers,
// so the board shows exactly what the sticker will look like.
export const DrawingBoard: React.FC<Props> = ({ disabled, onMakeSticker }) => {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [pen, setPen] = useState<StickerColor>('black');
  const [width, setWidth] = useState(WIDTHS[1].id);
  const drawing = useRef(false);

  const point = (e: React.PointerEvent<HTMLDivElement>): [number, number] => {
    const r = e.currentTarget.getBoundingClientRect();
    const k = r.width > 0 ? SIZE / r.width : 1;
    return [(e.clientX - r.left) * k, (e.clientY - r.top) * k];
  };

  const down = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drawing.current = true;
    // read the pointer now: updaters can run later (StrictMode re-runs them) when the event is gone
    const p = point(e);
    setStrokes((all) => [...all, { color: pen, width, points: [p] }]);
  };

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drawing.current) return;
    const p = point(e);
    setStrokes((all) => {
      const last = all[all.length - 1];
      if (!last) return all;
      const prev = last.points[last.points.length - 1];
      // skip sub-2px moves: fewer points, smaller sticker, same look
      if (Math.hypot(p[0] - prev[0], p[1] - prev[1]) < 2) return all;
      return [...all.slice(0, -1), { ...last, points: [...last.points, p] }];
    });
  };

  const up = () => {
    drawing.current = false;
  };

  const make = () => {
    const svg = drawingSvg(strokes, (Date.now() % 97) + 1);
    if (!svg) return;
    onMakeSticker(svgDataUrl(svg));
    setStrokes([]);
  };

  const preview = doodleSvg(
    strokes.map((s) => ({ shapes: strokePath(s.points), color: s.color, width: s.width })),
    PREVIEW_SEED,
    { x: 0, y: 0, size: SIZE },
  );

  return (
    <div className="draw-panel">
      <div
        className="draw-board"
        role="img"
        aria-label="Papan coret. Gambar dengan jari atau mouse."
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        // markup is built only from our own numbers and fixed colors
        dangerouslySetInnerHTML={{ __html: preview }}
      />
      <div className="draw-tools" role="group" aria-label="Warna pena">
        {PENS.map((p) => (
          <button key={p.id} type="button" className="sticker-color-btn" aria-pressed={pen === p.id} onClick={() => setPen(p.id)}>
            <span className={`color-dot color-${p.id}`} aria-hidden="true" />
            {p.label}
          </button>
        ))}
      </div>
      <div className="draw-tools" role="group" aria-label="Ukuran pena">
        {WIDTHS.map((w) => (
          <button key={w.id} type="button" className="sticker-color-btn" aria-pressed={width === w.id} onClick={() => setWidth(w.id)}>
            {w.label}
          </button>
        ))}
      </div>
      <div className="draw-actions">
        <button type="button" className="secondary" onClick={() => setStrokes((all) => all.slice(0, -1))} disabled={strokes.length === 0}>
          Batal
        </button>
        <button type="button" className="secondary" onClick={() => setStrokes([])} disabled={strokes.length === 0}>
          Hapus
        </button>
        <button type="button" className="primary" onClick={make} disabled={strokes.length === 0 || disabled}>
          Jadikan stiker
        </button>
      </div>
    </div>
  );
};
