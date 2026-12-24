import React, { useEffect, useId, useRef, useState } from 'react';
import { renderLdrStrip, renderPhoto, renderStrip } from '../domain/render';
import { initialState } from '../domain/session';
import { getStyle } from '../domain/styles';
import type { PhotoSlot } from '../domain/types';
import { cartoonPhoto } from './FrameShowcase';

type Mode = 'strip' | 'grid' | 'single' | 'ldr';

const MODES: { id: Mode; label: string }[] = [
  { id: 'strip', label: 'Strip' },
  { id: 'grid', label: '2×2' },
  { id: 'single', label: '1 foto' },
  { id: 'ldr', label: 'LDR' },
];

/** Cartoon sample photos, made once; null where there is no canvas (tests). */
let samples: Promise<PhotoSlot[] | null> | null = null;
function samplePhotos() {
  samples ??= Promise.all(
    [0, 1, 2, 3, 4, 5].map(async (i): Promise<PhotoSlot | null> => {
      const c = document.createElement('canvas');
      c.width = 640;
      c.height = 480;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      cartoonPhoto(ctx, 0, 0, 640, 480, 11 + i);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.9));
      return blob ? { id: `sample-${i}`, blob, capturedAt: 0, width: 640, height: 480 } : null;
    }),
  ).then((list) => (list.every(Boolean) ? (list as PhotoSlot[]) : null));
  return samples;
}

/** Operator preview of one built-in frame, rendered by the real export code with sample photos. */
export const FramePreview: React.FC<{ id: string; onClose: () => void }> = ({ id, onClose }) => {
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [mode, setMode] = useState<Mode>('strip');
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const st = getStyle(id);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  useEffect(() => {
    let live = true;
    setUrl(null);
    setFailed(false);
    (async () => {
      const photos = await samplePhotos();
      if (!photos) throw new Error('no canvas');
      const e = { ...initialState().edits, theme: id, text: 'Caption kita', includeDate: true, dateText: '24 Des 2026' };
      const canvas =
        mode === 'single'
          ? await renderPhoto(photos[0], e, id)
          : mode === 'ldr'
            ? await renderLdrStrip(photos.slice(0, 3), photos.slice(3, 6), e, id)
            : await renderStrip(photos.slice(0, mode === 'grid' ? 4 : 3), e, id, { layout: mode });
      if (live) setUrl(canvas.toDataURL('image/jpeg', 0.85));
    })().catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [id, mode]);

  return (
    <div className="dialog-backdrop" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="dialog-card frame-preview" role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <h2 id={titleId}>{st.label}</h2>
        <div className="style-chips" role="group" aria-label="Tata letak contoh">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`style-chip ${mode === m.id ? 'selected' : ''}`}
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div className="frame-preview-stage">
          {url ? (
            <img src={url} alt={`Contoh frame ${st.label}, ${MODES.find((m) => m.id === mode)!.label}`} />
          ) : (
            <p>{failed ? 'Contoh tidak bisa ditampilkan di browser ini.' : 'Menyiapkan contoh…'}</p>
          )}
        </div>
        <div className="dialog-actions">
          <button ref={closeRef} type="button" className="primary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
