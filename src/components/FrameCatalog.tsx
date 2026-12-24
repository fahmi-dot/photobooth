import React, { useState } from 'react';
import { hiddenStyles, setStyleShown } from '../domain/frameVisibility';
import { CATEGORIES, STYLES } from '../domain/styles';
import { FramePreview } from './FramePreview';
import { StyleThumb } from './StyleThumb';

/** Operator view of every built-in frame, grouped by category: a frame opens a full preview, and its switch shows or hides it for visitors. */
export const FrameCatalog: React.FC<{ onPreview?: (open: boolean) => void }> = ({ onPreview }) => {
  const [open, setOpen] = useState<string | null>(null);
  const [hidden, setHidden] = useState(hiddenStyles);
  const toggle = (id: string, shown: boolean) => {
    if (setStyleShown(id, shown)) setHidden(hiddenStyles());
  };
  const show = (id: string | null) => {
    setOpen(id);
    onPreview?.(id !== null);
  };
  return (
    <section className="frame-catalog" aria-label="Daftar frame bawaan">
      <div className="gallery-head frame-section">
        <div>
          <h2>Frame bawaan</h2>
          <p className="gallery-count">{STYLES.length - hidden.size} dari {STYLES.length} frame aktif · ketuk untuk melihat contoh</p>
        </div>
      </div>
      {CATEGORIES.map((cat) => {
        const list = STYLES.filter((st) => st.category === cat.id);
        if (list.length === 0) return null;
        return (
          <div key={cat.id} className="catalog-group">
            <h3>
              {cat.label} <span className="gallery-count">· {list.length}</span>
            </h3>
            <ul className="catalog-grid">
              {list.map((st) => (
                <li key={st.id} data-style-id={st.id} className={hidden.has(st.id) ? 'is-hidden' : undefined}>
                  <button type="button" className="catalog-item" onClick={() => show(st.id)} aria-label={`Lihat contoh ${st.label}`}>
                    <StyleThumb id={st.id} />
                    <small>{st.label}</small>
                  </button>
                  <button
                    type="button"
                    role="switch"
                    className="catalog-switch"
                    aria-checked={!hidden.has(st.id)}
                    aria-label={`Tampilkan ${st.label} ke pengunjung`}
                    onClick={() => toggle(st.id, hidden.has(st.id))}
                  >
                    <span className="catalog-switch-track" aria-hidden="true">
                      <span className="catalog-switch-knob" />
                    </span>
                    <span className="catalog-switch-text">{hidden.has(st.id) ? 'Sembunyi' : 'Tampil'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {open && <FramePreview id={open} onClose={() => show(null)} />}
    </section>
  );
};
