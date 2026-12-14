import React, { useCallback, useEffect, useState } from 'react';
import { FRAME_OVERLAYS } from '../domain/frameOverlays';
import { canvasToBlob, renderLdrStrip, renderPhoto, renderStrip } from '../domain/render';
import type { Action } from '../domain/session';
import type { PhotoSlot, SessionState } from '../domain/types';
import type { FullscreenNotice } from '../main';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { hasPin, saveResult } from '../domain/gallery';
import { useIdleReset } from '../domain/useIdleReset';
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  DownloadIcon,
  FullscreenIcon,
  LockIcon,
  ShareIcon,
  SparklesIcon,
} from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
  fullscreen?: () => void;
  isFullscreen?: boolean;
  fullNotice?: FullscreenNotice;
  clearFullNotice?: () => void;
}

export const ResultScreen: React.FC<Props> = ({
  s,
  d,
  nav,
  fullscreen,
  isFullscreen = false,
  fullNotice,
  clearFullNotice,
}) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState<'info' | 'success' | 'error'>('info');
  const [previewUrl, setPreviewUrl] = useState('');
  const [renderFailed, setRenderFailed] = useState(false);
  const [renderTick, setRenderTick] = useState(0);
  const [confirmRestart, setConfirmRestart] = useState(false);

  const getCanvas = useCallback(async () => {
    const slots = s.slots.filter(Boolean) as PhotoSlot[];
    const partnerSlots = s.partnerSlots.filter(Boolean) as PhotoSlot[];
    if (s.mode === 'ldr') {
      return await renderLdrStrip(slots, partnerSlots, s.edits, s.edits.theme);
    }
    return s.mode === 'strip'
      ? await renderStrip(slots, s.edits, s.edits.theme, { layout: s.layout })
      : await renderPhoto(slots[0], s.edits, s.edits.theme);
  }, [s.slots, s.partnerSlots, s.edits, s.mode, s.layout, s.sessionId]);

  useEffect(() => {
    let active = true;
    setRenderFailed(false);
    getCanvas()
      .then((canvas) => {
        if (!active) return;
        setPreviewUrl(canvas.toDataURL());
        // No PIN yet = no operator: saving would let the first visitor to set a PIN see everything.
        if (!hasPin()) return;
        // Same id per session (incl. retakes): re-renders overwrite the record instead of duplicating it.
        canvasToBlob(canvas, 'png')
          .then((blob) => saveResult({ id: s.sessionId, createdAt: Date.now(), mode: s.mode, blob }))
          .catch((err) => console.warn('gallery save failed', err));
      })
      .catch(() => {
        if (active) {
          setRenderFailed(true);
          setMsgKind('error');
          setMsg('Pratinjau belum dapat dibuat. Coba lagi.');
        }
      });
    return () => {
      active = false;
    };
  }, [getCanvas, renderTick]);

  const handleDownload = async () => {
    setBusy(true);
    setMsgKind('info');
    setMsg('Menyiapkan file…');
    try {
      const canvas = await getCanvas();
      const blob = await canvasToBlob(canvas, s.outputFormat);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `photobooth-${Date.now()}.${s.outputFormat}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setMsgKind('success');
      setMsg('Foto berhasil diunduh');
    } catch {
      setMsgKind('error');
      setMsg('File belum dapat dibuat. Coba lagi atau pilih format lain.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyImage = async () => {
    setBusy(true);
    setMsgKind('info');
    setMsg('Menyalin gambar…');
    try {
      const canvas = await getCanvas();
      const blob = await canvasToBlob(canvas, 'png');
      if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        setMsgKind('success');
        setMsg('Gambar disalin ke clipboard');
      } else {
        setMsgKind('info');
        setMsg('Salin otomatis tidak didukung browser ini. Gunakan tombol Unduh foto.');
      }
    } catch {
      setMsgKind('info');
      setMsg('Gagal menyalin gambar. Gunakan tombol Unduh foto.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    setMsgKind('info');
    setMsg('Membuka menu berbagi…');
    try {
      const canvas = await getCanvas();
      const blob = await canvasToBlob(canvas, 'png');
      const file = new File([blob], 'photobooth.png', { type: 'image/png' });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Hasil Photobooth',
          text: 'Lihat hasil foto saya!',
        });
        setMsg('');
      } else {
        setMsgKind('info');
        setMsg('Berbagi tidak tersedia atau dibatalkan. Unduh foto sebagai gantinya.');
      }
    } catch {
      setMsgKind('info');
      setMsg('Berbagi tidak tersedia atau dibatalkan. Unduh foto sebagai gantinya.');
    } finally {
      setBusy(false);
    }
  };

  const overlayLabel = FRAME_OVERLAYS.find((o) => o.id === s.edits.frameOverlay)?.label;

  // Kiosk: idle Result screen returns to Beranda so the next visitor never sees this photo.
  const idle = useIdleReset({
    timeoutMs: 60000,
    warnMs: 10000,
    paused: confirmRestart || busy,
    onReset: () => {
      d({ type: 'restart' });
      nav('home');
    },
  });

  return (
    <section className="result-view fade-in">
      {idle.secondsLeft !== null && (
        <div className="idle-warning" role="status" aria-live="polite">
          <span>Kembali ke beranda dalam {idle.secondsLeft}…</span>
          <button type="button" className="secondary" onClick={idle.stay}>
            Tetap di sini
          </button>
        </div>
      )}
      <div className="top-bar">
        <button type="button" className="secondary" onClick={() => nav('preview')}>
          ← Kembali
        </button>
        <h1>Hasil dan Unduh</h1>
        <div className="top-actions">
          {fullscreen && (
            <button
              type="button"
              className="secondary"
              aria-pressed={isFullscreen}
              onClick={fullscreen}
            >
              <FullscreenIcon size={18} />
              <span>{isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}</span>
            </button>
          )}
          <button type="button" className="danger-text" onClick={() => setConfirmRestart(true)}>
            Mulai baru
          </button>
        </div>
      </div>

      {fullNotice && fullNotice.kind === 'error' && (
        <div className="inline-alert info" role="status">
          <span className="inline-alert-text">
            <AlertIcon size={18} />
            <span>{fullNotice.message}</span>
          </span>
          {clearFullNotice && (
            <button type="button" className="secondary" onClick={clearFullNotice}>
              Tutup
            </button>
          )}
        </div>
      )}

      <div className="result-grid">
        <div className="final-preview card studio-preview-card">
          <div className="result-summary-bar">
            <span className="ready-pill">
              <SparklesIcon size={14} />
              <span>Siap disimpan &amp; dibagikan!</span>
            </span>
            {s.edits.frameOverlay && s.edits.frameOverlay !== 'none' && overlayLabel && (
              <span className="meta-pill accent-pill">Overlay: {overlayLabel}</span>
            )}
            {s.edits.stickers.length > 0 && (
              <span className="meta-pill">{s.edits.stickers.length} stiker terpasang</span>
            )}
          </div>
          <p className="privacy-note">
            <LockIcon size={15} />
            <span>Foto tersimpan lokal di perangkat ini.</span>
          </p>
          <div className="result-stage">
            <div className="printer-slot" aria-hidden="true" />
            <div className="printer-output">
            {renderFailed ? (
              <div className="render-error" role="alert">
                <p>Pratinjau belum dapat dibuat. Coba lagi.</p>
                <button type="button" className="secondary" onClick={() => setRenderTick((t) => t + 1)}>
                  Coba lagi
                </button>
              </div>
            ) : previewUrl ? (
              <img src={previewUrl} className="preview-image" alt="Hasil akhir photobooth" />
            ) : (
              <p className="loading-text" role="status">
                Menyiapkan hasil…
              </p>
            )}
            </div>
          </div>
        </div>

        <div className="result-actions card">
          <fieldset className="group">
            <legend>Format file</legend>
            <div className="radio-group" role="radiogroup" aria-label="Format file">
              <label className={`tile-label compact ${s.outputFormat === 'png' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="format"
                  checked={s.outputFormat === 'png'}
                  onChange={() => d({ type: 'format', value: 'png' })}
                />
                <span className="tile-copy">
                  <strong>PNG</strong>
                  <small>Kualitas terbaik</small>
                </span>
              </label>
              <label className={`tile-label compact ${s.outputFormat === 'jpeg' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="format"
                  checked={s.outputFormat === 'jpeg'}
                  onChange={() => d({ type: 'format', value: 'jpeg' })}
                />
                <span className="tile-copy">
                  <strong>JPEG</strong>
                  <small>Ukuran lebih ringan</small>
                </span>
              </label>
            </div>
          </fieldset>

          <div className="main-actions sticky-mobile-cta">
            <button type="button" className="primary big cta-glow" disabled={busy} onClick={handleDownload}>
              <DownloadIcon size={20} />
              <span>{busy ? 'Menyiapkan file…' : `Unduh foto (${s.outputFormat.toUpperCase()})`}</span>
            </button>
            <div className="secondary-actions-row">
              <button type="button" className="secondary" disabled={busy} onClick={handleCopyImage}>
                <CopyIcon size={18} />
                <span>Salin gambar</span>
              </button>
              <button type="button" className="secondary" disabled={busy} onClick={handleShare}>
                <ShareIcon size={18} />
                <span>Bagikan</span>
              </button>
            </div>
          </div>

          {msg && (
            <p className={`status-toast ${msgKind}`} role="status">
              {msgKind === 'success' && <CheckIcon size={16} />}
              {msgKind === 'error' && <AlertIcon size={16} />}
              <span>{msg}</span>
            </p>
          )}

          <div className="footer-actions">
            <button type="button" className="secondary" onClick={() => nav('preview')}>
              Edit lagi
            </button>
            <button type="button" className="danger" onClick={() => setConfirmRestart(true)}>
              Mulai baru
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmRestart}
        title="Mulai sesi baru?"
        description="Foto saat ini akan hilang jika belum diunduh."
        cancelLabel="Tetap"
        confirmLabel="Lanjutkan"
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
