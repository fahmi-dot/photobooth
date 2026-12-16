import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PinDialog } from '../components/PinDialog';
import { DownloadIcon, LockIcon } from '../components/Icons';
import { clearResults, deleteResult, listResults, type GalleryItem } from '../domain/gallery';
import { useIdleReset } from '../domain/useIdleReset';

type Entry = GalleryItem & { url: string };
type Confirm = { kind: 'one'; id: string } | { kind: 'all' } | null;

export const GalleryScreen: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [items, setItems] = useState<Entry[] | null>(null);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [pinStep, setPinStep] = useState<'enter' | 'set' | null>(null);
  const [notice, setNotice] = useState('');
  const [tick, setTick] = useState(0);
  // Operator walked away: close so the next visitor never sees stored photos.
  useIdleReset({ timeoutMs: 60000, warnMs: 10000, paused: confirm !== null, onReset: onClose });

  useEffect(() => {
    let active = true;
    let urls: string[] = [];
    listResults()
      .then((list) => {
        const entries = list.map((it) => ({ ...it, url: URL.createObjectURL(it.blob) }));
        urls = entries.map((e) => e.url);
        if (active) setItems(entries);
        else urls.forEach((u) => URL.revokeObjectURL(u));
      })
      .catch(() => active && setError('Galeri tidak dapat dibuka di browser ini.'));
    return () => {
      active = false;
      urls.forEach((u) => URL.revokeObjectURL(u));
    };
  }, [tick]);

  const runConfirm = async () => {
    const c = confirm;
    setConfirm(null);
    if (!c) return;
    try {
      if (c.kind === 'one') await deleteResult(c.id);
      else await clearResults();
      setTick((t) => t + 1);
    } catch {
      setError('Gagal menghapus foto. Coba lagi.');
    }
  };

  const download = (it: Entry) => {
    const a = document.createElement('a');
    a.href = it.url;
    a.download = `ourshoots-${it.createdAt}.png`;
    a.click();
  };

  return (
    <section className="gallery-screen fade-in">
      <div className="card">
        <div className="gallery-head">
          <div>
            <h1>Galeri Operator</h1>
            <p className="gallery-count">{items ? `${items.length} foto` : 'Memuat…'}</p>
          </div>
          <div className="gallery-toolbar">
            <button type="button" className="secondary" onClick={() => setPinStep('enter')}>
              Ganti PIN
            </button>
            <button
              type="button"
              className="danger"
              disabled={!items?.length}
              onClick={() => setConfirm({ kind: 'all' })}
            >
              Hapus semua
            </button>
            <button type="button" className="primary" onClick={onClose}>
              Tutup
            </button>
          </div>
        </div>
        <p className="privacy-note">
          <LockIcon size={15} />
          <span>
            PIN hanya menyembunyikan galeri dari pengunjung. Foto tersimpan tanpa enkripsi di browser perangkat ini.
          </span>
        </p>
        {notice && <p role="status">{notice}</p>}
        {error && <p role="alert">{error}</p>}
        {items && items.length === 0 && <p className="gallery-empty">Belum ada foto tersimpan.</p>}
        {items && items.length > 0 && (
          <ul className="gallery-grid">
            {items.map((it) => (
              <li key={it.id} className="gallery-item" data-gallery-id={it.id}>
                <img src={it.url} alt={`Hasil ${new Date(it.createdAt).toLocaleString('id-ID')}`} />
                <small>{new Date(it.createdAt).toLocaleString('id-ID')}</small>
                <div className="gallery-item-actions">
                  <button type="button" className="secondary" onClick={() => download(it)}>
                    <DownloadIcon size={16} />
                    <span>Unduh</span>
                  </button>
                  <button type="button" className="danger" onClick={() => setConfirm({ kind: 'one', id: it.id })}>
                    Hapus
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === 'all' ? 'Hapus semua foto?' : 'Hapus foto ini?'}
        description="Foto yang dihapus tidak bisa dikembalikan."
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
