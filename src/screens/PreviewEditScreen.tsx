import React, { useEffect, useRef, useState } from 'react';
import { FRAME_OVERLAYS } from '../domain/frameOverlays';
import { renderLdrStrip, renderPhoto, renderStrip } from '../domain/render';
import { complete } from '../domain/session';
import type { Action } from '../domain/session';
import { STICKERS } from '../domain/stickers';
import type {
  BorderStyle,
  BorderWidth,
  CaptionFontStyle,
  FilterId,
  FramePattern,
  PhotoSlot,
  SessionState,
  ThemeId,
} from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FrameOverlayPreview } from '../components/FrameOverlayPreview';
import { SparklesIcon } from '../components/Icons';
import { StickerSvg } from '../components/StickerSvg';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

type EditorTab = 'filter' | 'frame' | 'sticker' | 'text';

const FILTERS: { id: FilterId; label: string; swatch: string; tag?: string }[] = [
  { id: 'normal', label: 'Normal', swatch: 'linear-gradient(135deg, #e2e8f0, #94a3b8)' },
  { id: 'bright', label: 'Cerah', swatch: 'linear-gradient(135deg, #fef08a, #ffffff)' },
  { id: 'warm', label: 'Hangat', swatch: 'linear-gradient(135deg, #fb923c, #fef3c7)' },
  { id: 'cool', label: 'Dingin', swatch: 'linear-gradient(135deg, #38bdf8, #e0f2fe)' },
  { id: 'dreamy', label: 'Dreamy', swatch: 'linear-gradient(135deg, #f9a8d4, #ddd6fe)', tag: 'Baru' },
  { id: 'golden', label: 'Golden Hour', swatch: 'linear-gradient(135deg, #f59e0b, #fde68a)', tag: 'Baru' },
  { id: 'film', label: 'Film Analog', swatch: 'linear-gradient(135deg, #78716c, #d6d3d1)', tag: 'Baru' },
  { id: 'cyber', label: 'Cyber Duotone', swatch: 'linear-gradient(135deg, #312e81, #ec4899)', tag: 'Baru' },
  { id: 'vintage', label: 'Vintage', swatch: 'linear-gradient(135deg, #b45309, #fed7aa)' },
  { id: 'sepia', label: 'Sepia', swatch: 'linear-gradient(135deg, #92400e, #fde68a)' },
  { id: 'bw', label: 'Hitam Putih', swatch: 'linear-gradient(135deg, #1e293b, #cbd5e1)' },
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
  { id: 'hearts', label: 'Hati' },
  { id: 'stars', label: 'Bintang' },
  { id: 'checker', label: 'Catur' },
];

const FONT_STYLES: { id: CaptionFontStyle; label: string }[] = [
  { id: 'modern', label: 'Modern' },
  { id: 'serif', label: 'Klasik Serif' },
  { id: 'mono', label: 'Retro Mono' },
];

const QUICK_CAPTIONS = ['Best Day Ever ✨', 'Memori Manis ♥', 'Cekrek! 2026', 'Kita, selamanya'];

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
  subtitle: string;
  patch: Extract<Action, { type: 'applyPreset' }>['patch'];
}[] = [
  {
    id: 'scrapbook',
    label: 'Polaroid Tape',
    subtitle: 'Washi tape & hangat',
    patch: {
      filter: 'warm',
      theme: 'classic',
      borderStyle: 'polaroid',
      borderColor: '#17202A',
      borderWidth: 'medium',
      roundedCorners: false,
      pattern: 'plain',
      frameOverlay: 'tape',
      textColor: '#17202A',
      fontStyle: 'serif',
    },
  },
  {
    id: 'film35',
    label: 'Rol Film 35mm',
    subtitle: 'Sproket & grain analog',
    patch: {
      filter: 'film',
      theme: 'neon',
      borderStyle: 'solid',
      borderColor: '#334155',
      borderWidth: 'thin',
      roundedCorners: false,
      pattern: 'plain',
      frameOverlay: 'filmstrip',
      textColor: '#F8FAFC',
      fontStyle: 'mono',
    },
  },
  {
    id: 'magazine',
    label: 'Cover Majalah',
    subtitle: 'Editorial studio',
    patch: {
      filter: 'dramatic',
      theme: 'minimal',
      borderStyle: 'solid',
      borderColor: '#17202A',
      borderWidth: 'thin',
      roundedCorners: false,
      pattern: 'plain',
      frameOverlay: 'magazine',
      textColor: '#17202A',
      fontStyle: 'serif',
    },
  },
  {
    id: 'floral',
    label: 'Taman Bunga',
    subtitle: 'Dreamy & garland',
    patch: {
      filter: 'dreamy',
      theme: 'pastel',
      borderStyle: 'polaroid',
      borderColor: '#A78BFA',
      borderWidth: 'medium',
      roundedCorners: true,
      pattern: 'hearts',
      frameOverlay: 'floral',
      textColor: '#3B0764',
      fontStyle: 'serif',
    },
  },
  {
    id: 'kawaii',
    label: 'Pita Kawaii',
    subtitle: 'Ceria & menggemaskan',
    patch: {
      filter: 'bright',
      theme: 'colorful',
      borderStyle: 'dashed',
      borderColor: '#EF476F',
      borderWidth: 'medium',
      roundedCorners: true,
      pattern: 'dots',
      frameOverlay: 'kawaii',
      textColor: '#BE123C',
      fontStyle: 'modern',
    },
  },
  {
    id: 'arcade',
    label: 'Retro Arcade',
    subtitle: 'Cyber duotone & piksel',
    patch: {
      filter: 'cyber',
      theme: 'neon',
      borderStyle: 'double',
      borderColor: '#22D3EE',
      borderWidth: 'medium',
      roundedCorners: false,
      pattern: 'checker',
      frameOverlay: 'arcade',
      textColor: '#F8FAFC',
      fontStyle: 'mono',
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
      aria-label={`Foto ${index + 1}, ${slot ? 'sudah diambil' : 'belum diambil'}. Tekan untuk ambil ulang.`}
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
  const tabRefs = useRef<Record<EditorTab, HTMLButtonElement | null>>({
    filter: null,
    frame: null,
    sticker: null,
    text: null,
  });

  const TAB_ORDER: EditorTab[] = ['filter', 'frame', 'sticker', 'text'];

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const idx = TAB_ORDER.indexOf(tab);
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = TAB_ORDER[(idx + 1) % TAB_ORDER.length];
      setTab(next);
      tabRefs.current[next]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = TAB_ORDER[(idx - 1 + TAB_ORDER.length) % TAB_ORDER.length];
      setTab(prev);
      tabRefs.current[prev]?.focus();
    }
  };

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
      const partnerSlots = s.partnerSlots.filter(Boolean) as PhotoSlot[];
      if (slots.length === 0) return;
      if (s.mode === 'ldr' && partnerSlots.length !== slots.length) return;

      setRendering(true);
      setRenderError(null);
      try {
        const canvas =
          s.mode === 'ldr'
            ? await renderLdrStrip(slots, partnerSlots, s.edits, s.edits.theme, { includeStickers: false })
            : s.mode === 'strip'
              ? await renderStrip(slots, s.edits, s.edits.theme, { includeStickers: false, layout: s.layout })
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
    s.partnerSlots,
    s.mode,
    s.layout,
    s.edits.filter,
    s.edits.theme,
    s.edits.borderStyle,
    s.edits.borderColor,
    s.edits.borderWidth,
    s.edits.roundedCorners,
    s.edits.pattern,
    s.edits.frameOverlay,
    s.edits.text,
    s.edits.textColor,
    s.edits.fontStyle,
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
  const activeFilterLabel = FILTERS.find((f) => f.id === s.edits.filter)?.label ?? 'Normal';
  const activeOverlayMeta = FRAME_OVERLAYS.find((o) => o.id === s.edits.frameOverlay) ?? FRAME_OVERLAYS[0];

  return (
    <section className="preview-edit fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={() => setConfirmRestart(true)}>
          ← Mulai ulang
        </button>
        <div className="editor-title-group">
          <h1>Studio Edit</h1>
          <span className="editor-subtitle">Atur filter, overlay bingkai, stiker &amp; teks</span>
        </div>
        <button
          type="button"
          className="secondary reset-edits-btn"
          onClick={() => d({ type: 'resetEdits' })}
          title="Kembalikan semua edit ke pengaturan awal"
        >
          Reset edit
        </button>
      </div>

      <div className="editor-grid">
        <div className="preview-container card studio-preview-card">
          <div className="preview-meta-pills" aria-label="Ringkasan edit aktif">
            <span className="meta-pill">Filter: {activeFilterLabel}</span>
            <span className="meta-pill accent-pill">
              Overlay: {activeOverlayMeta.label}
            </span>
            {s.edits.stickers.length > 0 && (
              <span className="meta-pill">{s.edits.stickers.length} stiker</span>
            )}
          </div>

          <div className={`preview-stage ${s.mode === 'single' ? 'polaroid' : 'film-strip'}`} onClick={() => setSelectedStickerUid(null)}>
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
                    alt={`Pratinjau hasil ${
                      s.mode === 'ldr'
                        ? `LDR ${s.shotCount} pasang foto`
                        : s.mode === 'strip'
                          ? `strip ${s.shotCount} foto`
                          : 'foto tunggal'
                    } dengan tema ${s.edits.theme}`}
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

          {s.mode !== 'ldr' && (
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
          )}
        </div>

        <div className="controls-container card studio-controls-card">
          <div
            className="editor-tabs"
            role="tablist"
            aria-label="Kategori edit"
            onKeyDown={handleTabKeyDown}
          >
            <button
              ref={(el) => { tabRefs.current.filter = el; }}
              id="tab-filter"
              type="button"
              role="tab"
              aria-selected={tab === 'filter'}
              aria-controls="panel-filter"
              tabIndex={tab === 'filter' ? 0 : -1}
              className={`tab-btn ${tab === 'filter' ? 'active' : ''}`}
              onClick={() => setTab('filter')}
            >
              Filter
            </button>
            <button
              ref={(el) => { tabRefs.current.frame = el; }}
              id="tab-frame"
              type="button"
              role="tab"
              aria-selected={tab === 'frame'}
              aria-controls="panel-frame"
              tabIndex={tab === 'frame' ? 0 : -1}
              className={`tab-btn ${tab === 'frame' ? 'active' : ''}`}
              onClick={() => setTab('frame')}
            >
              Bingkai
            </button>
            <button
              ref={(el) => { tabRefs.current.sticker = el; }}
              id="tab-sticker"
              type="button"
              role="tab"
              aria-selected={tab === 'sticker'}
              aria-controls="panel-sticker"
              tabIndex={tab === 'sticker' ? 0 : -1}
              className={`tab-btn ${tab === 'sticker' ? 'active' : ''}`}
              onClick={() => setTab('sticker')}
            >
              Stiker {s.edits.stickers.length > 0 ? `(${s.edits.stickers.length})` : ''}
            </button>
            <button
              ref={(el) => { tabRefs.current.text = el; }}
              id="tab-text"
              type="button"
              role="tab"
              aria-selected={tab === 'text'}
              aria-controls="panel-text"
              tabIndex={tab === 'text' ? 0 : -1}
              className={`tab-btn ${tab === 'text' ? 'active' : ''}`}
              onClick={() => setTab('text')}
            >
              Teks
            </button>
          </div>

          {tab === 'filter' && (
            <div id="panel-filter" role="tabpanel" aria-labelledby="tab-filter" className="tab-panel">
              <fieldset className="group">
                <legend>Gaya cepat (Filter + Bingkai Overlay)</legend>
                <div className="preset-grid">
                  {PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="tile preset-tile preset-card"
                      onClick={() => d({ type: 'applyPreset', patch: preset.patch })}
                    >
                      <span className="preset-title">
                        <SparklesIcon size={15} />
                        <span>{preset.label}</span>
                      </span>
                      <small>{preset.subtitle}</small>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Efek warna &amp; filter foto</legend>
                <div className="tile-grid">
                  {FILTERS.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={s.edits.filter === f.id}
                      className={`tile ${s.edits.filter === f.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'filter', value: f.id })}
                    >
                      <span className="filter-swatch" style={{ background: f.swatch }} aria-hidden="true" />
                      <span>{f.label}</span>
                      {f.tag && <span className="new-tag">{f.tag}</span>}
                    </button>
                  ))}
                </div>
              </fieldset>
            </div>
          )}

          {tab === 'frame' && (
            <div id="panel-frame" role="tabpanel" aria-labelledby="tab-frame" className="tab-panel">
              <fieldset className="group">
                <legend>Bingkai Overlay (Menimpa di Atas Foto)</legend>
                <p className="field-hint">{activeOverlayMeta.description}</p>
                <div className="overlay-picker-grid">
                  {FRAME_OVERLAYS.map((ov) => (
                    <button
                      key={ov.id}
                      type="button"
                      aria-pressed={s.edits.frameOverlay === ov.id}
                      className={`overlay-card-btn ${s.edits.frameOverlay === ov.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'frameOverlay', value: ov.id })}
                      title={ov.description}
                    >
                      <FrameOverlayPreview id={ov.id} />
                      <span>{ov.label}</span>
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="group">
                <legend>Tema latar</legend>
                <div className="tile-grid">
                  {THEMES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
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
                      disabled={s.edits.borderStyle === 'none'}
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
                <legend>Motif latar bingkai</legend>
                <div className="tile-grid">
                  {PATTERNS.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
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
            <div id="panel-sticker" role="tabpanel" aria-labelledby="tab-sticker" className="tab-panel">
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
            <div id="panel-text" role="tabpanel" aria-labelledby="tab-text" className="tab-panel">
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
                  {Array.from(s.edits.text).length >= 80
                    ? 'Batas maksimal 80 karakter tercapai.'
                    : 'Muncul di bagian bawah bingkai.'}
                </small>

                <div className="quick-captions">
                  {QUICK_CAPTIONS.map((cap) => (
                    <button
                      key={cap}
                      type="button"
                      className="caption-chip"
                      onClick={() => d({ type: 'text', value: cap })}
                    >
                      {cap}
                    </button>
                  ))}
                </div>
              </div>

              <fieldset className="group">
                <legend>Gaya huruf</legend>
                <div className="tile-grid">
                  {FONT_STYLES.map((fs) => (
                    <button
                      key={fs.id}
                      type="button"
                      aria-pressed={s.edits.fontStyle === fs.id}
                      className={`tile ${s.edits.fontStyle === fs.id ? 'selected' : ''}`}
                      onClick={() => d({ type: 'fontStyle', value: fs.id })}
                    >
                      {fs.label}
                    </button>
                  ))}
                </div>
              </fieldset>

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
                  <label className="color-picker-chip" title="Pilih warna teks custom">
                    <span>Custom</span>
                    <input
                      type="color"
                      aria-label="Warna teks custom"
                      value={s.edits.textColor}
                      onChange={(e) => d({ type: 'textColor', value: e.target.value })}
                    />
                  </label>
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

          <div className="sticky-mobile-cta preview-cta-bar">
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
