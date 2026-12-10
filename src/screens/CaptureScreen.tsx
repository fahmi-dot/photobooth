import React, { useEffect, useRef, useState } from 'react';
import { openCamera, stopCamera, captureFrame } from '../domain/camera';
import { runCountdown } from '../domain/countdown';
import { reducer } from '../domain/session';
import type { SessionState } from '../domain/types';

interface Props {
  s: SessionState;
  d: React.Dispatch<any>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

export const CaptureScreen: React.FC<Props> = ({ s, d, nav }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<{ stream: MediaStream } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  
  const [status, setStatus] = useState('Menyiapkan kamera…');
  const [countdown, setCountdown] = useState<number | string>('');
  const [flash, setFlash] = useState(false);

  const start = async (facing = s.facing) => {
    try {
      setStatus('Menyiapkan kamera…');
      const c = await openCamera(facing);
      if (camRef.current) stopCamera(camRef.current);
      camRef.current = c;
      if (videoRef.current) {
        videoRef.current.srcObject = c.stream;
        await videoRef.current.play();
      }
      setStatus('Kamera siap');
      d({ type: 'error', value: null });
    } catch (e: any) {
      let msg = 'Terjadi masalah. Coba lagi atau kembali ke Beranda.';
      if (e.name === 'NotAllowedError') msg = 'Kami perlu izin kamera untuk memotret. Izinkan kamera di pengaturan browser, lalu coba lagi.';
      if (e.name === 'NotFoundError') msg = 'Kamera tidak ditemukan di perangkat ini.';
      if (e.name === 'NotReadableError') msg = 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.';
      if (e.name === 'OverconstrainedError') msg = 'Kamera tidak dapat digunakan. Coba kamera lain atau kembali ke Beranda.';
      d({ type: 'error', value: msg });
      setStatus('Gagal memuat kamera');
    }
  };

  const switchCamera = () => {
    const nextFacing = s.facing === 'user' ? 'environment' : 'user';
    d({ type: 'facing', value: nextFacing });
    start(nextFacing);
  };

  useEffect(() => {
    start();
    const handleVisibility = () => {
      if (document.hidden) {
        abortRef.current?.abort();
        if (camRef.current) stopCamera(camRef.current);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      abortRef.current?.abort();
      if (camRef.current) stopCamera(camRef.current);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const take = async () => {
    if (!videoRef.current || countdown) return;
    
    abortRef.current = new AbortController();
    setCountdown('3');
    
    try {
      await runCountdown((e) => {
        setCountdown(e === 'captured' ? 'Cekrek!' : e);
        if (e === 'captured') {
          setFlash(true);
          setTimeout(() => setFlash(false), 200);
        }
      }, abortRef.current.signal);

      const p = await captureFrame(videoRef.current);
      const targetSlot = s.activeSlot ?? s.slots.findIndex(v => !v);
      const currentSlot = targetSlot < 0 ? 0 : targetSlot;
      
      const photoAction = { type: 'photo' as const, slot: currentSlot, photo: p };
      const nextState = reducer(s, photoAction);
      d(photoAction);

      if (s.mode === 'single' || (currentSlot === s.shotCount - 1)) {
        if (camRef.current) stopCamera(camRef.current);
        nav('preview', nextState);
      } else {
        setStatus(`Foto ${currentSlot + 2} dari ${s.shotCount}`);
        setCountdown('');
      }
    } catch (e) {
      if (!abortRef.current?.signal.aborted) {
        d({ type: 'error', value: 'Foto belum berhasil diambil. Coba lagi.' });
        setStatus('Gagal mengambil foto');
      }
    } finally {
      abortRef.current = null;
    }
  };

  return (
    <section className="capture-view">
      <div className="top-bar">
        <button className="secondary" onClick={() => nav('home')}>← Beranda</button>
        <span className="status-badge" role="status">{status}</span>
        <button className="secondary" onClick={switchCamera}>Ganti Kamera</button>
        <button className="danger-text" onClick={() => { if(confirm('Mulai ulang sesi?')) nav('home') }}>Mulai ulang</button>
      </div>

      <div className={`video-container ${flash ? 'flash' : ''}`}>
        <video ref={videoRef} playsInline muted autoPlay aria-label="Pratinjau kamera" />
        {countdown && <div className="countdown-overlay" aria-live="assertive">{countdown}</div>}
        {s.error && <div className="error-overlay" role="alert">
          <p>{s.error}</p>
          <div className="error-actions">
            <button onClick={() => start()}>Coba lagi</button>
            <button onClick={() => nav('home')}>Kembali ke Beranda</button>
          </div>
        </div>}
      </div>

      <div className="capture-controls">
        <p className="progress-text" aria-live="polite">
          {s.mode === 'strip' ? `Foto ${s.slots.filter(Boolean).length} dari ${s.shotCount}` : ''}
        </p>
        <button 
          className="primary big capture-btn" 
          onClick={take} 
          disabled={!!countdown || status !== 'Kamera siap'}
        >
          {countdown ? 'Mengambil…' : 'Ambil foto'}
        </button>
      </div>
    </section>
  );
};
