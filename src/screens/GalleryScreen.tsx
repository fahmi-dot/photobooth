import React, { useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { FrameCatalog } from '../components/FrameCatalog';
import { PinDialog } from '../components/PinDialog';
import { LockIcon } from '../components/Icons';
import { deleteFrame, listFrames, saveFrame } from '../domain/gallery';
import { frameFromFile } from '../domain/frameUpload';
import type { CustomFrame } from '../domain/types';
import { useIdleReset } from '../domain/useIdleReset';

type FrameEntry = CustomFrame & { url: string };

export const GalleryScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [error, setError] = useState('');
  /** id of the custom frame waiting for delete confirmation */
  const [confirm, setConfirm] = useState<string | null>(null);
  const [pinStep, setPinStep] = useState<'enter' | 'set' | null>(null);
  const [notice, setNotice] = useState('');
  const [frames, setFrames] = useState<FrameEntry[]>([]);
  const [frameTick, setFrameTick] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  // Operator walked away: close so the next visitor never reaches the operator settings.
  useIdleReset({ timeoutMs: 60000, warnMs: 10000, paused: confirm !== null || previewing, onReset: onClose });

  useEffect(() => {
    let active = true;
    let urls: string[] = [];
    listFrames()
      .then((list) => {
        const entries = list.map((f) => ({ ...f, url: URL.createObjectURL(f.blob) }));
        urls = entries.map((e) => e.url);
        if (active) setFrames(entries);
        else urls.forEach((u) => URL.revokeObjectURL(u));
      })
      .catch(() => active && setError('Bingkai tidak dapat dibuka di browser ini.'));
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [frameTick]);

  const uploadFrame = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    try {
      await saveFrame(await frameFromFile(file));
      setFrameTick((t) => t + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah bingkai.');
    }
  };

  const runConfirm = async () => {
    const id = confirm;
    setConfirm(null);
    if (!id) return;
    try {
      await deleteFrame(id);
      setFrameTick((t) => t + 1);
    } catch {
      setError('Gagal menghapus bingkai. Coba lagi.');
    }
  };

  return (
    <section className="gallery-screen fade-in">
      <div className="card">
        <div className="gallery-head">
          <div>
            <h1>Panel Operator</h1>
            <p className="gallery-count">Atur frame yang tampil ke pengunjung</p>
          </div>
          <div className="gallery-toolbar">
            <button type="button" className="secondary" onClick={() => setPinStep('enter')}>
              Ganti PIN
            </button>
            <button type="button" className="primary" onClick={onClose}>
              Tutup
            </button>
          </div>
        </div>
        <p className="privacy-note">
          <LockIcon size={15} />
          <span>Foto pengunjung tidak disimpan di perangkat ini. Hasilnya hanya dibawa pulang oleh pengunjung.</span>
        </p>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}

        <div className="gallery-head frame-section">
          <h2>Bingkai</h2>
          <button type="button" className="secondary" onClick={() => fileRef.current?.click()}>
            Unggah bingkai PNG
          </button>
          <input ref={fileRef} type="file" accept="image/png" hidden onChange={uploadFrame} />
        </div>
        {frames.length > 0 && (
          <ul className="gallery-grid">
            {frames.map((f) => (
              <li key={f.id} className="gallery-item" data-frame-id={f.id}>
                <img src={f.url} alt={`Bingkai ${f.name}`} />
                <small>
                  {f.name} · {f.holes.length} kotak
                </small>
                <div className="gallery-item-actions">
                  <button type="button" className="danger" onClick={() => setConfirm(f.id)}>
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <FrameCatalog onPreview={setPreviewing} />
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title="Hapus bingkai ini?"
        description="Bingkai yang dihapus tidak bisa dikembalikan."
        cancelLabel="Batal"
        confirmLabel="Hapus"
        onCancel={() => setConfirm(null)}
        onConfirm={runConfirm}
      />
      {pinStep && (
        <PinDialog
          key={pinStep}
          mode={pinStep}
          onCancel={() => setPinStep(null)}
          onSuccess={() => {
            if (pinStep === 'enter') return setPinStep('set');
            setPinStep(null);
            setNotice('PIN berhasil diganti.');
          }}
        />
      )}
    </section>
  );
};
