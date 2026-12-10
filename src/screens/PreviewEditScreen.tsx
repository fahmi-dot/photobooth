import React, { useEffect, useState } from 'react';
import { renderPhoto, renderStrip } from '../domain/render';
import { complete } from '../domain/session';
import type { Action } from '../domain/session';
import type { FilterId, PhotoSlot, SessionState, ThemeId } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

const FILTERS: { id: FilterId; label: string; swatch: string }[] = [
  { id: 'normal', label: 'Normal', swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)' },
  { id: 'bw', label: 'Hitam Putih', swatch: 'linear-gradient(135deg, #1e293b, #cbd5e1)' },
  { id: 'sepia', label: 'Sepia', swatch: 'linear-gradient(135deg, #92400e, #fde68a)' },
  { id: 'vintage', label: 'Vintage', swatch: 'linear-gradient(135deg, #b45309, #fed7aa)' },
  { id: 'bright', label: 'Cerah', swatch: 'linear-gradient(135deg, #fef08a, #ffffff)' },
];

const THEMES: { id: ThemeId; label: string; border: string; accent: string }[] = [
  { id: 'classic', label: 'Klasik', border: '#17202A', accent: '#F5B642' },
  { id: 'colorful', label: 'Warna', border: '#EF476F', accent: '#6D28D9' },
  { id: 'minimal', label: 'Minimalis', border: '#D0D5DD', accent: '#17202A' },
  { id: 'festival', label: 'Festival', border: '#FB8500', accent: '#E63946' },
];

const SlotThumbnail: React.FC<{
  slot: PhotoSlot | null;
  index: number;
  active: boolean;
  onRetake: () => void;
}> = ({ slot, index, active, onRetake }) => {
  const [thumbUrl, setThumbUrl] = useState<string>('');

  useEffect(() => {
    if (!slot) {
      setThumbUrl('');
      return;
    }
    const url = URL.createObjectURL(slot.blob);
    setThumbUrl(url);
    return () => {
      URL.revokeObjectURL(url);
    };
  }, [slot]);

  return (
    <button
      type="button"
      className={`thumb-btn ${active ? 'active' : ''}`}
      onClick={onRetake}
      aria-label={`Ambil ulang foto ${index + 1}${slot ? '' : ' (belum diambil)'}`}
    >
      {thumbUrl ? <img src={thumbUrl} alt={`Foto ${index + 1}`} /> : <span className="empty-slot">Belum diambil</span>}
      <span className="retake-label">Ambil Ulang #{index + 1}</span>
    </button>
  );
};

export const PreviewEditScreen: React.FC<Props> = ({ s, d, nav }) => {
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [renderTick, setRenderTick] = useState(0);

  useEffect(() => {
    let active = true;
    const updatePreview = async () => {
      const slots = s.slots.filter(Boolean) as PhotoSlot[];
      if (slots.length === 0) return;

      setRendering(true);
      setRenderError(null);
      try {
        const canvas =
          s.mode === 'strip'
            ? await renderStrip(slots, s.edits, s.edits.theme)
            : await renderPhoto(slots[0], s.edits, s.edits.theme);
        if (active) {
          setPreviewUrl(canvas.toDataURL());
        }
      } catch {
        if (active) {
          setRenderError('Pratinjau belum dapat dibuat. Coba lagi.');
        }
      } finally {
        if (active) {
          setRendering(false);
        }
      }
    };

    updatePreview();
    return () => {
      active = false;
    };
  }, [s.slots, s.edits, s.mode, renderTick]);

  const confirmRetakeSlot = () => {
    if (retakeIndex === null) return;
    const idx = retakeIndex;
    setRetakeIndex(null);
    d({ type: 'active', slot: idx });
    nav('capture');
  };

  const handleFinalize = () => {
    d({ type: 'finalize' });
    nav('result', { ...s, finalized: complete(s) });
  };

  return (
    <section className="preview-edit fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={() => setConfirmRestart(true)}>
          ← Mulai ulang
        </button>
        <h1>Pratinjau / Edit</h1>
      </div>

      <div className="editor-grid">
        <div className="preview-container card">
          <div className="preview-stage">
            {rendering && (
              <div className="render-overlay" role="status">
                Menyiapkan pratinjau…
              </div>
            )}
            {renderError ? (
              <div className="render-error" role="alert">
                <p>{renderError}</p>
                <button type="button" className="secondary" onClick={() => setRenderTick((t) => t + 1)}>
                  Coba lagi
                </button>
              </div>
            ) : (
              previewUrl && (
                <img
                  src={previewUrl}
                  className="preview-image"
                  alt={`Pratinjau hasil ${s.mode === 'strip' ? `strip ${s.shotCount} foto` : 'foto tunggal'} dengan tema ${s.edits.theme}`}
                />
              )
            )}
          </div>

          <div className="slot-section">
            <p className="slot-hint">Klik foto di bawah jika ingin mengambil ulang slot tertentu:</p>
            <div className="slot-thumbnails">
              {s.slots.map((slot, i) => (
                <SlotThumbnail
                  key={i}
                  slot={slot}
                  index={i}
                  active={s.activeSlot === i}
                  onRetake={() => {
                    if (slot) {
                      setRetakeIndex(i);
                    } else {
                      d({ type: 'active', slot: i });
                      nav('capture');
                    }
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="controls-container card">
          <fieldset className="group">
            <legend>Filter</legend>
            <div className="tile-grid">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  disabled={rendering}
                  aria-pressed={s.edits.filter === f.id}
                  className={`tile ${s.edits.filter === f.id ? 'selected' : ''}`}
                  onClick={() => d({ type: 'filter', value: f.id })}
                >
                  <span className="filter-swatch" style={{ background: f.swatch }} aria-hidden="true" />
                  <span>{f.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <fieldset className="group">
            <legend>Tema bingkai</legend>
            <div className="tile-grid">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  disabled={rendering}
                  aria-pressed={s.edits.theme === t.id}
                  className={`tile ${s.edits.theme === t.id ? 'selected' : ''}`}
                  onClick={() => d({ type: 'theme', value: t.id })}
                >
                  <span
                    className="theme-swatch"
                    style={{ borderColor: t.border, backgroundColor: t.accent }}
                    aria-hidden="true"
                  />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="form-group">
            <div className="label-row">
              <label htmlFor="edit-text">Teks tambahan (opsional)</label>
              <small className="char-count">{Array.from(s.edits.text).length}/80</small>
            </div>
            <div className="input-wrap">
              <input
                id="edit-text"
                type="text"
                value={s.edits.text}
                maxLength={80}
                placeholder="Tulis pesan singkat…"
                aria-describedby="text-help"
                onChange={(e) => d({ type: 'text', value: e.target.value })}
              />
              {s.edits.text && (
                <button
                  type="button"
                  className="clear-input-btn"
                  aria-label="Hapus teks tambahan"
                  onClick={() => d({ type: 'text', value: '' })}
                >
                  ×
                </button>
              )}
            </div>
            <small id="text-help" className="field-hint">
              Muncul di bagian bawah bingkai.
            </small>
          </div>

          <label className="checkbox-label">
            <input
              type="checkbox"
              checked={s.edits.includeDate}
              onChange={(e) => d({ type: 'date', value: e.target.checked })}
            />
            <span>Tambahkan tanggal ({s.edits.dateText})</span>
          </label>

          <button
            type="button"
            className="primary big finalize-btn"
            disabled={!complete(s) || rendering || !!renderError}
            onClick={handleFinalize}
          >
            Simpan foto
          </button>
        </div>
      </div>

      <ConfirmDialog
        open={retakeIndex !== null}
        title={`Ambil ulang foto ke-${(retakeIndex ?? 0) + 1}?`}
        description="Foto di slot ini akan diganti dengan jepretan baru. Slot lain dan edit Anda tetap disimpan."
        cancelLabel="Tetap"
        confirmLabel="Ambil ulang"
        onCancel={() => setRetakeIndex(null)}
        onConfirm={confirmRetakeSlot}
      />

      <ConfirmDialog
        open={confirmRestart}
        title="Mulai ulang sesi?"
        description="Semua foto dan edit saat ini akan dihapus dan kembali ke Beranda."
        cancelLabel="Tetap mengedit"
        confirmLabel="Mulai ulang"
        onCancel={() => setConfirmRestart(false)}
        onConfirm={() => {
          setConfirmRestart(false);
          d({ type: 'restart' });
          nav('home');
        }}
      />
    </section>
  );
};
