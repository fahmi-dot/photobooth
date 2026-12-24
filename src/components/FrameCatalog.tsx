import React from 'react';
import { CATEGORIES, STYLES } from '../domain/styles';
import { StyleThumb } from './StyleThumb';

/** Operator view of every built-in frame, grouped by category. */
export const FrameCatalog: React.FC = () => (
  <section className="frame-catalog" aria-label="Daftar frame bawaan">
    <div className="gallery-head frame-section">
      <div>
        <h2>Frame bawaan</h2>
        <p className="gallery-count">{STYLES.length} frame</p>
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
                <StyleThumb id={st.id} />
                <small>{st.label}</small>
              </li>
            ))}
          </ul>
        </div>
      );
    })}
  </section>
);
