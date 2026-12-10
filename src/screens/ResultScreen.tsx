import React, { useEffect, useState } from 'react';
import { renderPhoto, renderStrip, canvasToBlob } from '../domain/render';
import { initialState, reducer } from '../domain/session';
import type { SessionState } from '../domain/types';

interface Props {
  s: SessionState;
  d: React.Dispatch<any>;
  nav: (screen: SessionState['screen']) => void;
}

export const ResultScreen: React.FC<Props> = ({ s, d, nav }) => {
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    let active = true;
    getCanvas().then(canvas => {
      if (active) setPreviewUrl(canvas.toDataURL());
    }).catch(() => setMsg('Pratinjau hasil belum dapat dibuat.'));
    return () => { active = false; };
  }, [s.slots, s.edits, s.mode]);

  const getCanvas = async () => {
    const slots = s.slots.filter(Boolean) as any[];
    return s.mode === 'strip' 
      ? await renderStrip(slots, s.edits, s.edits.theme)
      : await renderPhoto(slots[0], s.edits, s.edits.theme);
  };

  const handleDownload = async () => {
    setBusy(true);
    setMsg('Menyiapkan file…');
    try {
      const canvas = await getCanvas();
      const blob = await canvasToBlob(canvas, s.outputFormat);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `photobooth-${Date.now()}.${s.outputFormat}`;
      link.click();
      URL.revokeObjectURL(url);
      setMsg('Berhasil diunduh!');
    } catch (e) {
      setMsg('Gagal mengunduh. Coba lagi.');
    } finally {
      setBusy(false);
    }
  };

  const handleShare = async () => {
    setBusy(true);
    setMsg('Membuka menu berbagi…');
    try {
      const canvas = await getCanvas();
      const blob = await canvasToBlob(canvas, 'png');
      const file = new File([blob], 'photobooth.png', { type: 'image/png' });
      
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Hasil Photobooth',
          text: 'Lihat hasil foto saya!'
        });
        setMsg('');
      } else {
        throw new Error('Share unsupported');
      }
    } catch (e) {
      setMsg('Berbagi tidak tersedia atau dibatalkan. Unduh foto sebagai gantinya.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestart = () => {
    if (confirm('Mulai sesi baru? Foto saat ini akan hilang.')) {
      d({ type: 'restart' });
      nav('home');
    }
  };

  return (
    <section className="result-view fade-in">
      <h1>Hasil dan Unduh</h1>
      
      <div className="result-grid">
        <div className="final-preview card">
          <p className="privacy-note">Foto tetap di perangkat ini dan hilang saat mulai ulang/muat ulang.</p>
          {previewUrl ? <img src={previewUrl} className="preview-image" alt="Hasil akhir photobooth" /> : <p role="status">Menyiapkan hasil…</p>}
        </div>

        <div className="result-actions card">
          <fieldset className="group">
            <legend>Format file</legend>
            <div className="radio-group">
              <label>
                <input 
                  type="radio" 
                  name="format"
                  checked={s.outputFormat === 'png'} 
                  onChange={() => d({ type: 'format', value: 'png' })} 
                />
                PNG
              </label>
              <label>
                <input 
                  type="radio" 
                  name="format"
                  checked={s.outputFormat === 'jpeg'} 
                  onChange={() => d({ type: 'format', value: 'jpeg' })} 
                />
                JPEG
              </label>
            </div>
          </fieldset>

          <div className="main-actions">
            <button className="primary big" disabled={busy} onClick={handleDownload}>
              {busy ? 'Proses…' : `Unduh ${s.outputFormat.toUpperCase()}`}
            </button>
            <button className="secondary big" disabled={busy} onClick={handleShare}>Bagikan</button>
          </div>

          <div className="footer-actions">
            <button className="secondary" onClick={() => nav('preview')}>Edit lagi</button>
            <button className="danger" onClick={handleRestart}>Mulai baru</button>
          </div>

          {msg && <p className="status-toast" role="status">{msg}</p>}
        </div>
      </div>
    </section>
  );
};
