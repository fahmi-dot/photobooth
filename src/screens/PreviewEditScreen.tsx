import React, { useEffect, useRef, useState } from 'react';
import { renderFramed, renderLdrStrip, renderPhoto, renderStrip } from '../domain/render';
import { hiddenStyles, visibleStyles } from '../domain/frameVisibility';
import { CATEGORIES, getStyle, STYLES, type StyleCategory } from '../domain/styles';
import { StyleThumb } from '../components/StyleThumb';
import { clampPan, type FramePos } from '../domain/frames';
import { listFrames } from '../domain/gallery';
import { complete } from '../domain/session';
import type { Action } from '../domain/session';
import { STICKER_GROUPS, STICKERS } from '../domain/stickers';
import type { CaptionFontStyle, CustomFrame, LdrSeam, PhotoSlot, SessionState, StickerColor, ThemeId } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { StickerImage } from '../components/StickerImage';
import { DrawingBoard } from '../components/DrawingBoard';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

type EditorTab = 'gaya' | 'draw' | 'sticker' | 'text';

const TABS: { id: EditorTab; label: string }[] = [
  { id: 'gaya', label: 'Gaya' },
  { id: 'draw', label: 'Coret' },
  { id: 'sticker', label: 'Stiker' },
  { id: 'text', label: 'Teks' },
];

const STICKER_COLORS: { id: StickerColor; label: string }[] = [
  { id: 'black', label: 'Hitam' },
  { id: 'white', label: 'Putih' },
  { id: 'lime', label: 'Lime' },
];


/** how the two LDR photos in a row are joined */
const SEAM_CHOICES: { id: LdrSeam; label: string }[] = [
  { id: 'cut', label: 'Sambung polos' },
  { id: 'stitch', label: 'Benang' },
  { id: 'tape', label: 'Selotip' },
];

const FONT_STYLES: { id: CaptionFontStyle; label: string }[] = [
  { id: 'hand', label: 'Tulisan tangan' },
  { id: 'bold', label: 'Tebal' },
  { id: 'type', label: 'Ketik' },
];

const QUICK_CAPTIONS = ['Best day ever', 'Kita ✦ 2026', 'Core memory', 'Main character'];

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
  const [tab, setTab] = useState<EditorTab>('gaya');
  const [styleCat, setStyleCat] = useState<StyleCategory | 'bingkai'>(() =>
    s.edits.frame ? 'bingkai' : getStyle(s.edits.theme).category,
  );
  // follow outside changes (Reset edit, a new frame) so the pressed chip shows the active style
  useEffect(() => {
    setStyleCat(s.edits.frame ? 'bingkai' : getStyle(s.edits.theme).category);
  }, [s.edits.theme, s.edits.frame]);
  // the default (or reset) style may be one the operator switched off: move to the first one still on
  useEffect(() => {
    const first = visibleStyles()[0];
    if (!s.edits.frame && first && hiddenStyles().has(s.edits.theme)) d({ type: 'theme', value: first.id });
  }, [s.edits.theme, s.edits.frame, d]);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [canvasSize, setCanvasSize] = useState<{ w: number; h: number }>({ w: 792, h: 672 });
  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [retakeIndex, setRetakeIndex] = useState<number | null>(null);
  const [confirmRestart, setConfirmRestart] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [selectedStickerUid, setSelectedStickerUid] = useState<string | null>(null);
  const [frames, setFrames] = useState<Array<{ frame: CustomFrame; url: string }>>([]);
  const [selectedHole, setSelectedHole] = useState<number | null>(null);
  const holeDragRef = useRef<{ index: number; x: number; y: number; start: FramePos } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ uid: string; offsetX: number; offsetY: number } | null>(null);
  const tabRefs = useRef<Record<EditorTab, HTMLButtonElement | null>>({
    gaya: null,
    draw: null,
    sticker: null,
    text: null,
  });

  const TAB_ORDER = TABS.map((t) => t.id);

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
    let urls: string[] = [];
    listFrames()
      .then((list) => {
        const entries = list.map((frame) => ({ frame, url: URL.createObjectURL(frame.blob) }));
        urls = entries.map((e) => e.url);
        if (active) setFrames(entries);
        else urls.forEach((u) => URL.revokeObjectURL(u));
      })
      .catch(() => {}); // no IndexedDB: built-in styles only
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, []);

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
        const canvas = s.edits.frame
          ? await renderFramed(slots, s.edits, { includeStickers: false })
          : s.mode === 'ldr'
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
    s.edits.text,
    s.edits.fontStyle,
    s.edits.includeDate,
    s.edits.ldrSeam,
    s.edits.dateText,
    s.edits.frame,
    s.edits.framePos,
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

  const frame = s.edits.frame;
  const activeHole = frame && selectedHole !== null && selectedHole < frame.holes.length ? selectedHole : null;
  const photoCount = s.slots.length;
  const fittingFrames = s.mode === 'ldr' ? [] : frames.filter((f) => f.frame.holes.length === photoCount);
  // frames still loading, failed or deleted: never leave an empty Bingkai grid with no chip pressed
  // frames the operator switched off stay out of the picker, except the one in use
  const hidden = hiddenStyles();
  const pickable = STYLES.filter((st) => !hidden.has(st.id) || st.id === s.edits.theme);
  const shownCat = styleCat === 'bingkai' && fittingFrames.length === 0 ? getStyle(s.edits.theme).category : styleCat;

  const adjustHole = (index: number, pos: FramePos) => {
    const slot = s.slots[index];
    if (!frame || !slot) return;
    d({ type: 'framePos', index, pos: clampPan(slot.width, slot.height, frame.holes[index], pos) });
  };

  const handleHolePointerDown = (e: React.PointerEvent<HTMLButtonElement>, index: number) => {
    e.stopPropagation();
    setSelectedHole(index);
    holeDragRef.current = { index, x: e.clientX, y: e.clientY, start: s.edits.framePos[index] };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  // shortcut: every move re-renders the whole canvas; throttle if drag lags on weak kiosks
  const handleHolePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = holeDragRef.current;
    const rect = stageRef.current?.getBoundingClientRect();
    if (!drag || !frame || !rect || rect.width === 0) return;
    const hole = frame.holes[drag.index];
    const screenScale = rect.width / frame.width;
    adjustHole(drag.index, {
      ...drag.start,
      panX: drag.start.panX + (e.clientX - drag.x) / (hole.w * screenScale),
      panY: drag.start.panY + (e.clientY - drag.y) / (hole.h * screenScale),
    });
  };

  const handleHolePointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    holeDragRef.current = null;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  };

  const activeSticker = s.edits.stickers.find((item) => item.uid === selectedStickerUid) ?? null;
  const stickerBaseWidthPercent =
    ((Math.min(canvasSize.w, canvasSize.h) * 0.14) / Math.max(1, canvasSize.w)) * 100;

  return (
    <section className="preview-edit fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={() => setConfirmRestart(true)}>
          🡰 Mulai ulang
        </button>
        <div className="editor-title-group">
          <h1>Studio Edit</h1>
          <span className="editor-subtitle">Pilih gaya, filter, stiker &amp; teks</span>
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
                    alt={`Pratinjau hasil ${
                      s.mode === 'ldr'
                        ? `LDR ${s.shotCount} pasang foto`
                        : s.mode === 'strip'
                          ? `strip ${s.shotCount} foto`
                          : 'foto tunggal'
                    } dengan gaya ${frame ? frame.name : getStyle(s.edits.theme).label}`}
                  />
                  {frame?.holes.map((hole, i) => (
                    <button
                      key={i}
                      type="button"
                      className={`frame-hole ${activeHole === i ? 'selected' : ''}`}
                      aria-label={`Atur foto ${i + 1}`}
                      aria-pressed={activeHole === i}
                      style={{
                        left: `${(hole.x / frame.width) * 100}%`,
                        top: `${(hole.y / frame.height) * 100}%`,
                        width: `${(hole.w / frame.width) * 100}%`,
                        height: `${(hole.h / frame.height) * 100}%`,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedHole(i);
                      }}
                      onPointerDown={(e) => handleHolePointerDown(e, i)}
                      onPointerMove={handleHolePointerMove}
                      onPointerUp={handleHolePointerUp}
                      onPointerCancel={handleHolePointerUp}
                    />
                  ))}
                  {s.edits.stickers.map((stk) => {
                    const isSelected = stk.uid === selectedStickerUid;
                    const meta = STICKERS.find((m) => m.id === stk.stickerId);
                    return (
                      <button
                        key={stk.uid}
                        type="button"
                        className={`placed-sticker ${isSelected ? 'selected' : ''}`}
                        aria-label={`Stiker ${meta?.label ?? 'coretan'}. Geser atau gunakan panah untuk memindah.`}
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
                        {stk.stickerId === 'drawing' ? (
                          <img src={stk.src} alt="" aria-hidden="true" draggable={false} />
                        ) : (
                          <StickerImage id={stk.stickerId} color={stk.color} />
                        )}
                      </button>
                    );
                  })}
                </div>
              )
            )}
          </div>

          {frame && activeHole !== null && (
            <label className="slider-field frame-zoom">
              <span>Zoom foto {activeHole + 1}</span>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                aria-label="Zoom foto"
                value={s.edits.framePos[activeHole]?.zoom ?? 1}
                onChange={(e) =>
                  adjustHole(activeHole, { ...s.edits.framePos[activeHole], zoom: Number(e.target.value) })
                }
              />
            </label>
          )}
          {frame && activeHole === null && (
            <p className="sticker-tip">Tip: Ketuk dan geser foto di dalam bingkai untuk mengatur posisinya.</p>
          )}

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
          <div className="editor-tabs" role="tablist" aria-label="Kategori edit" onKeyDown={handleTabKeyDown}>
            {TABS.map((t) => (
              <button
                key={t.id}
                ref={(el) => {
                  tabRefs.current[t.id] = el;
                }}
                id={`tab-${t.id}`}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                className={`tab-btn ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div id={`panel-${tab}`} role="tabpanel" aria-labelledby={`tab-${tab}`} className="tab-panel">
            {tab === 'gaya' && (
              <>
                {s.mode === 'ldr' && (
                  <div className="style-chips" role="group" aria-label="Sambungan foto berdua">
                    {SEAM_CHOICES.map((c) => {
                      const on = (s.edits.ldrSeam ?? 'cut') === c.id;
                      return (
                        <button key={c.id} type="button" className={`style-chip ${on ? 'selected' : ''}`} aria-pressed={on} onClick={() => d({ type: 'ldrSeam', value: c.id })}>
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                <div className="style-chips" role="group" aria-label="Kategori gaya">
                  {[...CATEGORIES.filter((c) => c.id === 'polos' || pickable.some((st) => st.category === c.id)), ...(fittingFrames.length > 0 ? [{ id: 'bingkai' as const, label: 'Bingkai' }] : [])].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      className={`style-chip ${shownCat === c.id ? 'selected' : ''}`}
                      aria-pressed={shownCat === c.id}
                      onClick={() => setStyleCat(c.id)}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
                {shownCat === 'polos' && (
                  <label className="own-color">
                    <span>Warna sendiri</span>
                    <input
                      type="color"
                      aria-label="Warna sendiri"
                      value={s.edits.theme.startsWith('solid:') ? s.edits.theme.slice(6).toLowerCase() : '#ffc0cb'}
                      onChange={(e) => {
                        d({ type: 'theme', value: `solid:${e.target.value}` });
                        if (frame) d({ type: 'frame', frame: null });
                      }}
                    />
                  </label>
                )}
                {shownCat === 'bingkai' ? (
                  <div className="choice-grid style-grid">
                    {fittingFrames.map(({ frame: f, url }) => {
                      const on = frame?.id === f.id;
                      return (
                        <button
                          type="button"
                          aria-pressed={on}
                          className={`choice ${on ? 'selected' : ''}`}
                          key={f.id}
                          onClick={() => {
                            setSelectedHole(null);
                            d({ type: 'frame', frame: f });
                          }}
                        >
                          <img className="frame-thumb" src={url} alt="" aria-hidden="true" />
                          <span>{f.name}</span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="choice-grid style-grid">
                    {pickable.filter((st) => st.category === shownCat).map((st) => {
                      const on = !frame && s.edits.theme === st.id;
                      return (
                        <button
                          type="button"
                          aria-pressed={on}
                          className={`choice style-choice ${on ? 'selected' : ''}`}
                          key={st.id}
                          onClick={() => {
                            d({ type: 'theme', value: st.id });
                            if (frame) d({ type: 'frame', frame: null });
                          }}
                        >
                          <StyleThumb id={st.id} />
                          <span>{st.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </>
            )}

            {tab === 'draw' && (
              <DrawingBoard
                disabled={s.edits.stickers.length >= 16}
                onMakeSticker={(src) => d({ type: 'addDrawing', src })}
              />
            )}

            {tab === 'sticker' && (
              <>
                {STICKER_GROUPS.map((g) => (
                  <div key={g.id} className="sticker-group" role="group" aria-label={g.label}>
                    <h4 className="sticker-group-title">{g.label}</h4>
                    <div className="sticker-picker-grid">
                      {STICKERS.filter((stk) => stk.group === g.id).map((stk) => (
                        <button
                          key={stk.id}
                          type="button"
                          className="sticker-choice-btn"
                          aria-label={`Tambah stiker ${stk.label}`}
                          disabled={s.edits.stickers.length >= 16}
                          onClick={() => d({ type: 'addSticker', stickerId: stk.id })}
                        >
                          <StickerImage id={stk.id} color={stk.color} />
                        </button>
                      ))}
                    </div>
                  </div>
                ))}

                {activeSticker ? (
                  <div className="active-sticker-panel">
                    {activeSticker.stickerId !== 'drawing' && !STICKERS.find((m) => m.id === activeSticker.stickerId)?.art && (
                    <div className="sticker-colors" role="group" aria-label="Warna stiker">
                      {STICKER_COLORS.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          className="sticker-color-btn"
                          aria-pressed={activeSticker.color === c.id}
                          onClick={() => d({ type: 'updateSticker', uid: activeSticker.uid, patch: { color: c.id } })}
                        >
                          <span className={`color-dot color-${c.id}`} aria-hidden="true" />
                          {c.label}
                        </button>
                      ))}
                    </div>
                    )}
                    <label className="slider-field">
                      <span>Ukuran</span>
                      <input
                        type="range"
                        min="0.5"
                        max="2.2"
                        step="0.05"
                        value={activeSticker.scale}
                        onChange={(e) =>
                          d({ type: 'updateSticker', uid: activeSticker.uid, patch: { scale: Number(e.target.value) } })
                        }
                      />
                    </label>
                    <label className="slider-field">
                      <span>Putar</span>
                      <input
                        type="range"
                        min="-45"
                        max="45"
                        step="1"
                        value={activeSticker.rotation}
                        onChange={(e) =>
                          d({ type: 'updateSticker', uid: activeSticker.uid, patch: { rotation: Number(e.target.value) } })
                        }
                      />
                    </label>
                    <div className="sticker-quick-actions">
                      <button type="button" className="secondary" onClick={() => d({ type: 'removeSticker', uid: activeSticker.uid })}>
                        Hapus stiker
                      </button>
                      {s.edits.stickers.length > 1 && (
                        <button type="button" className="danger-text" onClick={() => d({ type: 'clearStickers' })}>
                          Hapus semua
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="field-hint">Ketuk stiker untuk menempel, lalu geser di foto.</p>
                )}
              </>
            )}

            {tab === 'text' && frame && <p className="field-hint">Teks tidak tersedia untuk bingkai kustom.</p>}

            {tab === 'text' && !frame && (
              <div className="text-panel">
                <div className="input-wrap">
                  <input
                    id="edit-text"
                    type="text"
                    value={s.edits.text}
                    maxLength={80}
                    placeholder="Tulis caption…"
                    aria-label="Caption"
                    onChange={(e) => d({ type: 'text', value: e.target.value })}
                  />
                  {s.edits.text && (
                    <button type="button" className="clear-input-btn" aria-label="Hapus caption" onClick={() => d({ type: 'text', value: '' })}>
                      ×
                    </button>
                  )}
                </div>
                <div className="quick-captions">
                  {QUICK_CAPTIONS.map((cap) => (
                    <button key={cap} type="button" className="caption-chip" onClick={() => d({ type: 'text', value: cap })}>
                      {cap}
                    </button>
                  ))}
                </div>
                <div className="choice-grid three">
                  {FONT_STYLES.map((fs) => (
                    <button
                      type="button"
                      aria-pressed={s.edits.fontStyle === fs.id}
                      className={`choice ${s.edits.fontStyle === fs.id ? 'selected' : ''}`}
                      key={fs.id}
                      onClick={() => d({ type: 'fontStyle', value: fs.id })}
                    >
                      <span className={`font-sample font-${fs.id}`}>Aa</span>
                      <span>{fs.label}</span>
                    </button>
                  ))}
                </div>
                <label className="checkbox-label">
                  <input type="checkbox" checked={s.edits.includeDate} onChange={(e) => d({ type: 'date', value: e.target.checked })} />
                  <span>Tambahkan tanggal ({s.edits.dateText})</span>
                </label>
              </div>
            )}
          </div>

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
