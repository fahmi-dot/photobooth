import React, { useState } from 'react';
import { CATEGORIES, STYLES } from '../domain/styles';
import { FramePreview } from './FramePreview';
import { StyleThumb } from './StyleThumb';

/** Operator view of every built-in frame, grouped by category; a frame opens a full preview. */
export const FrameCatalog: React.FC<{ onPreview?: (open: boolean) => void }> = ({ onPreview }) => {
  const [open, setOpen] = useState<string | null>(null);
  const show = (id: string | null) => {
    setOpen(id);
    onPreview?.(id !== null);
  };
  return (
    <section className="frame-catalog" aria-label="Daftar frame bawaan">
      <div className="gallery-head frame-section">
        <div>
          <h2>Frame bawaan</h2>
          <p className="gallery-count">{STYLES.length} frame · ketuk untuk melihat contoh</p>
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
                <li key={st.id} data-style-id={st.id}>
                  <button type="button" className="catalog-item" onClick={() => show(st.id)} aria-label={`Lihat contoh ${st.label}`}>
                    <StyleThumb id={st.id} />
                    <small>{st.label}</small>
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
