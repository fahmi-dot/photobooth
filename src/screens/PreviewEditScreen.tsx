import React, { useEffect, useRef, useState } from 'react';
import { renderPhoto, renderStrip } from '../domain/render';
import { complete } from '../domain/session';
import type { Action } from '../domain/session';
import { STICKERS } from '../domain/stickers';
import type {
  BorderStyle,
  BorderWidth,
  FilterId,
  FramePattern,
  PhotoSlot,
  SessionState,
  ThemeId,
} from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StickerSvg } from '../components/StickerSvg';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

type EditorTab = 'filter' | 'frame' | 'sticker' | 'text';

const FILTERS: { id: FilterId; label: string; swatch: string }[] = [
  { id: 'normal', label: 'Normal', swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)' },
  { id: 'bw', label: 'Hitam Putih', swatch: 'linear-gradient(135deg, #1e293b, #cbd5e1)' },
  { id: 'sepia', label: 'Sepia', swatch: 'linear-gradient(135deg, #92400e, #fde68a)' },
  { id: 'vintage', label: 'Vintage', swatch: 'linear-gradient(135deg, #b45309, #fed7aa)' },
  { id: 'bright', label: 'Cerah', swatch: 'linear-gradient(135deg, #fef08a, #ffffff)' },
  { id: 'warm', label: 'Hangat', swatch: 'linear-gradient(135deg, #fb923c, #fef3c7)' },
  { id: 'cool', label: 'Dingin', swatch: 'linear-gradient(135deg, #38bdf8, #e0f2fe)' },
  { id: 'dramatic', label: 'Dramatis', swatch: 'linear-gradient(135deg, #0f172a, #64748b)' },
];

const THEMES: { id: ThemeId; label: string; bg: string; border: string }[] = [
  { id: 'classic', label: 'Klasik', bg: '#FFFFFF', border: '#17202A' },
  { id: 'colorful', label: 'Warna', bg: '#FFF5F8', border: '#EF476F' },
  { id: 'minimal', label: 'Minimalis', bg: '#FFFFFF', border: '#D0D5DD' },
  { id: 'festival', label: 'Festival', bg: '#FFFBF2', border: '#FB8500' },
  { id: 'pastel', label: 'Pastel', bg: '#FAF5FF', border: '#A78BFA' },
  { id: 'neon', label: 'Neon', bg: '#0F172A', border: '#22D3EE' },
];

const BORDER_STYLES: { id: BorderStyle; label: string }[] = [
  { id: 'double', label: 'Ganda' },
  { id: 'solid', label: 'Solid' },
  { id: 'dashed', label: 'Putus' },
  { id: 'polaroid', label: 'Polaroid' },
  { id: 'none', label: 'Tanpa' },
];

const BORDER_WIDTHS: { id: BorderWidth; label: string }[] = [
  { id: 'thin', label: 'Tipis' },
  { id: 'medium', label: 'Sedang' },
  { id: 'thick', label: 'Tebal' },
];

const PATTERNS: { id: FramePattern; label: string }[] = [
  { id: 'plain', label: 'Polos' },
  { id: 'dots', label: 'Polkadot' },
  { id: 'confetti', label: 'Konfeti' },
  { id: 'stripes', label: 'Garis' },
];

const BORDER_COLORS = [
  { color: '#17202A', label: 'Hitam Elegan' },
  { color: '#FFFFFF', label: 'Putih Studio' },
  { color: '#6D28D9', label: 'Ungu Utama' },
  { color: '#EF476F', label: 'Merah Muda' },
  { color: '#FB8500', label: 'Oranye Pesta' },
  { color: '#F59E0B', label: 'Emas Hangat' },
  { color: '#0EA5E9', label: 'Biru Langit' },
  { color: '#10B981', label: 'Mint Segar' },
  { color: '#22D3EE', label: 'Cyan Neon' },
];

const TEXT_COLORS = [
  { color: '#17202A', label: 'Gelap' },
  { color: '#FFFFFF', label: 'Putih' },
  { color: '#6D28D9', label: 'Ungu' },
  { color: '#BE123C', label: 'Merah Muda' },
  { color: '#B45309', label: 'Emas' },
  { color: '#F8FAFC', label: 'Terang' },
];

const PRESETS: {
  id: string;
  label: string;
  patch: Extract<Action, { type: 'applyPreset' }>['patch'];
}[] = [
  {
    id: 'polaroid',
    label: 'Polaroid Klasik',
    patch: {
      filter: 'warm',
      theme: 'classic',
      borderStyle: 'polaroid',
      borderColor: '#17202A',
      borderWidth: 'medium',
      roundedCorners: false,
      pattern: 'plain',
      textColor: '#17202A',
    },
  },
  {
    id: 'party',
    label: 'Pesta Ceria',
    patch: {
      filter: 'bright',
      theme: 'festival',
      borderStyle: 'double',
      borderColor: '#EF476F',
      borderWidth: 'thick',
      roundedCorners: true,
      pattern: 'confetti',
      textColor: '#17202A',
    },
  },
  {
    id: 'mono',
    label: 'Monokrom',
    patch: {
      filter: 'bw',
      theme: 'minimal',
      borderStyle: 'solid',
      borderColor: '#17202A',
      borderWidth: 'thin',
      roundedCorners: false,
      pattern: 'plain',
      textColor: '#17202A',
    },
  },
  {
    id: 'neon',
    label: 'Neon Malam',
    patch: {
      filter: 'dramatic',
      theme: 'neon',
      borderStyle: 'double',
      borderColor: '#22D3EE',
      borderWidth: 'medium',
      roundedCorners: true,
      pattern: 'stripes',
      textColor: '#F8FAFC',
    },
  },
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
  const [tab, setTab] = useState<EditorTab>('filter');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 792, h: 672 });
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ uid: string; offsetX: number; offsetY: number } | null>(null);

  // Auto-select latest added sticker
  const prevStickerCountRef = useRef(s.edits.stickers.length);
  useEffect(() => {
    if (s.edits.stickers.length > prevStickerCountRef.current) {
      const newest = s.edits.stickers[s.edits.stickers.length - 1];
      if (newest) setSelectedStickerUid(newest.uid);
    } else if (
      selectedStickerUid &&
      !s.edits.stickers.some((item) => item.uid === selectedStickerUid)
    ) {
      setSelectedStickerUid(s.edits.stickers[s.edits.stickers.length - 1]?.uid ?? null);
    }
    prevStickerCountRef.current = s.edits.stickers.length;
  }, [s.edits.stickers, selectedStickerUid]);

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
            ? await renderStrip(slots, s.edits, s.edits.theme, { includeStickers: false })
            : await renderPhoto(slots[0], s.edits, s.edits.theme, { includeStickers: false });
        if (active) {
          setCanvasSize({ w: canvas.width, h: canvas.height });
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
  }, [
    s.slots,
    s.mode,
    s.edits.filter,
    s.edits.theme,
    s.edits.borderStyle,
    s.edits.borderColor,
    s.edits.borderWidth,
    s.edits.roundedCorners,
    s.edits.pattern,
    s.edits.text,
    s.edits.textColor,
    s.edits.includeDate,
    s.edits.dateText,
    renderTick,
  ]);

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

  const handleStickerPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    uid: string,
    x: number,
    y: number,
  ) => {
    e.stopPropagation();
    setSelectedStickerUid(uid);
    setTab('sticker');
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) return;
    const pointerX = (e.clientX - rect.left) / rect.width;
    const pointerY = (e.clientY - rect.top) / rect.height;
    dragRef.current = {
      uid,
      offsetX: pointerX - x,
      offsetY: pointerY - y,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handleStickerPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!drag || !rect || rect.width === 0 || rect.height === 0) return;
    const nextX = (e.clientX - rect.left) / rect.width - drag.offsetX;
    const nextY = (e.clientY - rect.top) / rect.height - drag.offsetY;
    d({
      type: 'updateSticker',
      uid: drag.uid,
      patch: { x: nextX, y: nextY },
    });
  };

  const handleStickerPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (dragRef.current) {
      dragRef.current = null;
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleStickerKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, uid: string, x: number, y: number) => {
    const step = e.shiftKey ? 0.05 : 0.02;
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      d({ type: 'updateSticker', uid, patch: { x: x - step } });
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      d({ type: 'updateSticker', uid, patch: { x: x + step } });
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      d({ type: 'updateSticker', uid, patch: { y: y - step } });
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      d({ type: 'updateSticker', uid, patch: { y: y + step } });
    } else if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault();
      d({ type: 'removeSticker', uid });
    }
  };

  const activeSticker = s.edits.stickers.find((item) => item.uid === selectedStickerUid) ?? null;
  const stickerBaseWidthPercent =
    ((Math.min(canvasSize.w, canvasSize.h) * 0.14) / Math.max(1, canvasSize.w)) * 100;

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
          <div className="preview-stage" onClick={() => setSelectedStickerUid(null)}>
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
                <div
                  ref={stageRef}
                  className="preview-canvas-wrap"
                  style={{ aspectRatio: `${canvasSize.w} / ${canvasSize.h}` }}
                >
                  <img
                    src={previewUrl}
                    className="preview-image"
                    draggable={false}
                    alt={`Pratinjau hasil ${s.mode === 'strip' ? `strip ${s.shotCount} foto` : 'foto tunggal'} dengan tema ${s.edits.theme}`}
                  />
                  {s.edits.stickers.map((stk) => {
                    const isSelected = stk.uid === selectedStickerUid;
                    const meta = STICKERS.find((m) => m.id === stk.stickerId);
                    return (
                      <button
                        key={stk.uid}
                        type="button"
                        className={`placed-sticker ${isSelected ? 'selected' : ''}`}
                        aria-label={`Stiker ${meta?.label ?? stk.stickerId}. Geser atau gunakan panah untuk memindah.`}
                        style={{
                          left: `${stk.x * 100}%`,
                          top: `${stk.y * 100}%`,
                          width: `${stickerBaseWidthPercent}%`,
                          transform: `translate(-50%, -50%) scale(${stk.scale}) rotate(${stk.rotation}deg)`,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStickerUid(stk.uid);
                          setTab('sticker');
                        }}
                        onPointerDown={(e) => handleStickerPointerDown(e, stk.uid, stk.x, stk.y)}
                        onPointerMove={handleStickerPointerMove}
                        onPointerUp={handleStickerPointerUp}
                        onPointerCancel={handleStickerPointerUp}
                        onKeyDown={(e) => handleStickerKeyDown(e, stk.uid, stk.x, stk.y)}
                      >
                        <StickerSvg id={stk.stickerId} size={100} />
                      </button>
                    );
                  })}
                </div>
              )
            )}
          </div>

          {s.edits.stickers.length > 0 && (
            <p className="sticker-tip">
              Tip: Geser stiker langsung di atas foto untuk memindah posisi ({s.edits.stickers.length} terpasang).
            </p>
          )}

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
          <div className="editor-tabs" role="tablist" aria-label="Kategori edit">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'filter'}
              className={`tab-btn ${tab === 'filter' ? 'active' : ''}`}
              onClick={() => setTab('filter')}
            >
              Filter
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'frame'}
              className={`tab-btn ${tab === 'frame' ? 'active' : ''}`}
              onClick={() => setTab('frame')}
            >
              Bingkai
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'sticker'}
              className={`tab-btn ${tab === 'sticker' ? 'active' : ''}`}
              onClick={() => setTab('sticker')}
            >
              Stiker {s.edits.stickers.length > 0 ? `(${s.edits.stickers.length})` : ''}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'text'}
              className={`tab-btn ${tab === 'text' ? 'active' : ''}`}
              onClick={() => setTab('text')}
            >
              Teks
            </button>
          </div>

          {tab === 'filter' && (
            <div role="tabpanel" className="tab-panel">
              <fieldset className="group">
                <legend>Gaya cepat</legend>
                <div className="tile-grid">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="tile preset-tile"
                      disabled={rendering}
                      onClick={() => d({ type: 'applyPreset', patch: preset.patch })}
                    >
                      ✨ {preset.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Efek warna &amp; filter</legend>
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
            </div>
          )}

          {tab === 'frame' && (
            <div role="tabpanel" className="tab-panel">
              <fieldset className="group">
                <legend>Tema latar</legend>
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
                        style={{ borderColor: t.border, backgroundColor: t.bg }}
                        aria-hidden="true"
                      />
                      <span>{t.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Gaya border</legend>
                <div className="tile-grid">
                  {BORDER_STYLES.map((bs) => (
                    <button
                      key={bs.id}
                      type="button"
                      disabled={rendering}
                      aria-pressed={s.edits.borderStyle === bs.id}
                      className={`tile ${s.edits.borderStyle === bs.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'borderStyle', value: bs.id })}
                    >
                      {bs.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Ketebalan border</legend>
                <div className="tile-grid">
                  {BORDER_WIDTHS.map((bw) => (
                    <button
                      key={bw.id}
                      type="button"
                      disabled={rendering || s.edits.borderStyle === 'none'}
                      aria-pressed={s.edits.borderWidth === bw.id}
                      className={`tile ${s.edits.borderWidth === bw.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'borderWidth', value: bw.id })}
                    >
                      {bw.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Warna border</legend>
                <div className="color-swatches">
                  {BORDER_COLORS.map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      disabled={s.edits.borderStyle === 'none'}
                      className={`color-dot-btn ${s.edits.borderColor.toLowerCase() === c.color.toLowerCase() ? 'selected' : ''}`}
                      aria-label={`Pilih warna border ${c.label}`}
                      title={c.label}
                      style={{ backgroundColor: c.color }}
                      onClick={() => d({ type: 'borderColor', value: c.color })}
                    />
                  ))}
                  <label className="color-picker-chip" title="Pilih warna custom">
                    <span>Custom</span>
                    <input
                      type="color"
                      aria-label="Warna border custom"
                      value={s.edits.borderColor}
                      disabled={s.edits.borderStyle === 'none'}
                      onChange={(e) => d({ type: 'borderColor', value: e.target.value })}
                    />
                  </label>
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Motif bingkai</legend>
                <div className="tile-grid">
                  {PATTERNS.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      disabled={rendering}
                      aria-pressed={s.edits.pattern === pt.id}
                      className={`tile ${s.edits.pattern === pt.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'pattern', value: pt.id })}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={s.edits.roundedCorners}
                  onChange={(e) => d({ type: 'roundedCorners', value: e.target.checked })}
                />
                <span>Sudut foto membulat</span>
              </label>
            </div>
          )}

          {tab === 'sticker' && (
            <div role="tabpanel" className="tab-panel">
              <fieldset className="group">
                <legend>Tambah stiker ke foto</legend>
                <div className="sticker-picker-grid">
                  {STICKERS.map((stk) => (
                    <button
                      key={stk.id}
                      type="button"
                      className="sticker-choice-btn"
                      disabled={s.edits.stickers.length >= 16}
                      onClick={() => d({ type: 'addSticker', stickerId: stk.id })}
                    >
                      <StickerSvg id={stk.id} size={36} />
                      <span>{stk.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              {activeSticker ? (
                <div className="active-sticker-panel">
                  <div className="active-sticker-head">
                    <strong>
                      Atur stiker:{' '}
                      {STICKERS.find((m) => m.id === activeSticker.stickerId)?.label ?? activeSticker.stickerId}
                    </strong>
                    <button
                      type="button"
                      className="danger-text"
                      onClick={() => d({ type: 'removeSticker', uid: activeSticker.uid })}
                    >
                      Hapus
                    </button>
                  </div>

                  <label className="slider-field">
                    <span>Ukuran ({Math.round(activeSticker.scale * 100)}%)</span>
                    <input
                      type="range"
                      min="0.5"
                      max="2.2"
                      step="0.05"
                      value={activeSticker.scale}
                      onChange={(e) =>
                        d({
                          type: 'updateSticker',
                          uid: activeSticker.uid,
                          patch: { scale: Number(e.target.value) },
                        })
                      }
                    />
                  </label>

                  <label className="slider-field">
                    <span>Putar ({activeSticker.rotation}°)</span>
                    <input
                      type="range"
                      min="-45"
                      max="45"
                      step="1"
                      value={activeSticker.rotation}
                      onChange={(e) =>
                        d({
                          type: 'updateSticker',
                          uid: activeSticker.uid,
                          patch: { rotation: Number(e.target.value) },
                        })
                      }
                    />
                  </label>

                  <div className="sticker-quick-actions">
                    <button
                      type="button"
                      className="secondary"
                      onClick={() =>
                        d({
                          type: 'updateSticker',
                          uid: activeSticker.uid,
                          patch: { x: 0.5, y: 0.5, scale: 1, rotation: 0 },
                        })
                      }
                    >
                      Reset posisi
                    </button>
                    {s.edits.stickers.length > 1 && (
                      <button
                        type="button"
                        className="danger"
                        onClick={() => d({ type: 'clearStickers' })}
                      >
                        Hapus semua
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <p className="field-hint">
                  Pilih stiker di atas untuk menempelkannya, lalu geser langsung di foto.
                </p>
              )}
            </div>
          )}

          {tab === 'text' && (
            <div role="tabpanel" className="tab-panel">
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

              <fieldset className="group">
                <legend>Warna teks</legend>
                <div className="color-swatches">
                  {TEXT_COLORS.map((tc) => (
                    <button
                      key={tc.color}
                      type="button"
                      className={`color-dot-btn ${s.edits.textColor.toLowerCase() === tc.color.toLowerCase() ? 'selected' : ''}`}
                      aria-label={`Pilih warna teks ${tc.label}`}
                      title={tc.label}
                      style={{ backgroundColor: tc.color }}
                      onClick={() => d({ type: 'textColor', value: tc.color })}
                    />
                  ))}
                </div>
              </fieldset>

              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={s.edits.includeDate}
                  onChange={(e) => d({ type: 'date', value: e.target.checked })}
                />
                <span>Tambahkan tanggal ({s.edits.dateText})</span>
              </label>
            </div>
          )}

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
