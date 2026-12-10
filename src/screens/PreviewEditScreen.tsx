import React, { useEffect, useState } from 'react';
import { renderPhoto, renderStrip } from '../domain/render';
import { complete } from '../domain/session';
import type { SessionState, FilterId, ThemeId } from '../domain/types';

interface Props {
  s: SessionState;
  d: React.Dispatch<any>;
  nav: (screen: SessionState['screen']) => void;
}

export const PreviewEditScreen: React.FC<Props> = ({ s, d, nav }) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);

  useEffect(() => {
    const updatePreview = async () => {
      setRendering(true);
      try {
        const slots = s.slots.filter(Boolean) as any[];
        const canvas = s.mode === 'strip' 
          ? await renderStrip(slots, s.edits, s.edits.theme)
          : await renderPhoto(slots[0], s.edits, s.edits.theme);
        setPreviewUrl(canvas.toDataURL());
      } catch (e) {
        console.error(e);
      } finally {
        setRendering(false);
      }
    };
    updatePreview();
  }, [s.slots, s.edits, s.mode]);

  const handleRetake = (index: number) => {
    if (confirm(`Ambil ulang foto ke-${index + 1}? Foto saat ini akan diganti.`)) {
      d({ type: 'active', slot: index });
      nav('capture');
    }
  };

  const FILTERS: { id: FilterId; label: string }[] = [
    { id: 'normal', label: 'Normal' },
    { id: 'bw', label: 'Hitam Putih' },
    { id: 'sepia', label: 'Sepia' },
    { id: 'vintage', label: 'Vintage' },
    { id: 'bright', label: 'Cerah' },
  ];

  const THEMES: { id: ThemeId; label: string }[] = [
    { id: 'classic', label: 'Klasik' },
    { id: 'colorful', label: 'Warna' },
    { id: 'minimal', label: 'Minimalis' },
    { id: 'festival', label: 'Festival' },
  ];

  return (
    <section className="preview-edit fade-in">
      <div className="top-bar">
        <button className="secondary" onClick={() => nav('capture')}>← Kembali</button>
        <h1>Pratinjau / Edit</h1>
      </div>

      <div className="editor-grid">
        <div className="preview-container card">
          {rendering && <div className="render-overlay">Menyiapkan pratinjau…</div>}
          {previewUrl && <img src={previewUrl} className="preview-image" alt="Pratinjau hasil photobooth" />}
          
          <div className="slot-thumbnails">
            {s.slots.map((slot, i) => (
              <button 
                key={i} 
                className={`thumb-btn ${s.activeSlot === i ? 'active' : ''}`}
                onClick={() => handleRetake(i)}
                aria-label={`Ambil ulang foto ${i + 1}`}
              >
                {slot ? <img src={URL.createObjectURL(slot.blob)} alt="" /> : <div className="empty-slot">Kosong</div>}
                <span className="retake-label">Ganti</span>
              </button>
            ))}
          </div>
        </div>

        <div className="controls-container card">
          <fieldset className="group">
            <legend>Filter</legend>
            <div className="tile-grid">
              {FILTERS.map(f => (
                <button 
                  key={f.id}
                  className={`tile ${s.edits.filter === f.id ? 'selected' : ''}`}
                  onClick={() => d({ type: 'filter', value: f.id })}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="group">
            <legend>Tema</legend>
            <div className="tile-grid">
              {THEMES.map(t => (
                <button 
                  key={t.id}
                  className={`tile ${s.edits.theme === t.id ? 'selected' : ''}`}
                  onClick={() => d({ type: 'theme', value: t.id })}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className="form-group">
            <label htmlFor="edit-text">Teks tambahan (opsional)</label>
            <input 
              id="edit-text"
              type="text" 
              value={s.edits.text} 
              maxLength={80}
              placeholder="Tulis pesan singkat…"
              onChange={(e) => d({ type: 'text', value: e.target.value })}
            />
            <small>{s.edits.text.length}/80</small>
          </div>

          <label className="checkbox-label">
            <input 
              type="checkbox" 
              checked={s.edits.includeDate} 
              onChange={(e) => d({ type: 'date', value: e.target.checked })}
            />
            Tambahkan tanggal hari ini
          </label>

          <button 
            className="primary big finalize-btn" 
            disabled={!complete(s) || rendering}
            onClick={() => nav('result')}
          >
            Lanjut ke hasil
          </button>
        </div>
      </div>
    </section>
  );
};
