import React, { useCallback, useEffect, useState } from 'react';
import { canvasToBlob, renderPhoto, renderStrip } from '../domain/render';
import type { Action } from '../domain/session';
import type { PhotoSlot, SessionState } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CheckIcon, DownloadIcon, LockIcon, ShareIcon } from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

export const ResultScreen: React.FC<Props> = ({ s, d, nav }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgKind, setMsgKind] = useState<'info' | 'success' | 'error'>('info');
  const [previewUrl, setPreviewUrl] = useState('');
  const [confirmRestart, setConfirmRestart] = useState(false);

  const getCanvas = useCallback(async () => {
    const slots = s.slots.filter(Boolean) as PhotoSlot[];
    return s.mode === 'strip'
      ? await renderStrip(slots, s.edits, s.edits.theme)
      : await renderPhoto(slots[0], s.edits, s.edits.theme);
  }, [s.slots, s.edits, s.mode]);

  useEffect(() => {
    let active = true;
    getCanvas()
      .then((canvas) => {
        if (active) setPreviewUrl(canvas.toDataURL());
      })
      .catch(() => {
        if (active) {
          setMsgKind('error');
          setMsg('Pratinjau belum dapat dibuat. Coba lagi.');
        }
      });
    return () => {
      active = false;
    };
  }, [getCanvas]);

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
      setMsg('Foto berhasil diunduh!');
    } catch {
      setMsgKind('error');
      setMsg('File belum dapat dibuat. Coba lagi atau pilih format lain.');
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
        setMsg('Berbagi tidak tersedia di browser ini. Unduh foto sebagai gantinya.');
      }
    } catch (e) {
      const isAbort = e instanceof Error && e.name === 'AbortError';
      setMsgKind('info');
      setMsg(
        isAbort
          ? 'Berbagi dibatalkan. Unduh foto sebagai gantinya.'
          : 'Berbagi tidak tersedia atau dibatalkan. Unduh foto sebagai gantinya.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="result-view fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={() => nav('preview')}>
          ← Edit lagi
        </button>
        <h1>Hasil dan Unduh</h1>
      </div>

      <div className="result-grid">
        <div className="final-preview card">
          <div className="result-summary-bar">
            <span className="ready-pill">Siap disimpan &amp; dibagikan!</span>
            {s.edits.stickers.length > 0 && (
              <span className="meta-pill">{s.edits.stickers.length} stiker terpasang</span>
            )}
          </div>
          <p className="privacy-note">
            <LockIcon size={15} />
            <span>Foto tersimpan lokal di perangkat ini.</span>
          </p>
          {previewUrl ? (
            <img src={previewUrl} className="preview-image" alt="Hasil akhir photobooth" />
          ) : (
            <p className="loading-text" role="status">
              Menyiapkan hasil…
            </p>
          )}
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

          <div className="main-actions">
            <button type="button" className="primary big" disabled={busy} onClick={handleDownload}>
              <DownloadIcon size={20} />
              <span>{busy ? 'Menyiapkan file…' : `Unduh foto (${s.outputFormat.toUpperCase()})`}</span>
            </button>
            <button type="button" className="secondary big" disabled={busy} onClick={handleShare}>
              <ShareIcon size={18} />
              <span>Bagikan</span>
            </button>
          </div>

          {msg && (
            <p className={`status-toast ${msgKind}`} role="status">
              {msgKind === 'success' && <CheckIcon size={16} />}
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
        cancelLabel="Tetap di sini"
        confirmLabel="Mulai baru"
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
