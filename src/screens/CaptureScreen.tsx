import React, { useCallback, useEffect, useRef, useState } from 'react';
import { captureFrame, listCameras, mapCameraError, openCamera, stopCamera } from '../domain/camera';
import type { CameraErrorState } from '../domain/camera';
import { runCountdown } from '../domain/countdown';
import { complete, reducer } from '../domain/session';
import type { Action } from '../domain/session';
import type { Facing, SessionState } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { CameraIcon, SwitchCameraIcon } from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

export const CaptureScreen: React.FC<Props> = ({ s, d, nav }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const camRef = useRef<{ stream: MediaStream } | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const stateRef = useRef(s);
  stateRef.current = s;

  const [status, setStatus] = useState('Menyiapkan kamera…');
  const [countdown, setCountdown] = useState<number | string>('');
  const [flash, setFlash] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [hasMultipleCameras, setHasMultipleCameras] = useState(true);
  const [cameraError, setCameraError] = useState<CameraErrorState | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'leave' | 'restart' | null>(null);
  const [showGrid, setShowGrid] = useState(false);

  const start = useCallback(async (facing: Facing = stateRef.current.facing) => {
    setCameraError(null);
    setCaptureError(null);
    setCameraReady(false);
    setStatus('Menyiapkan kamera…');

    try {
      const c = await openCamera(facing);
      if (!mountedRef.current) {
        stopCamera(c);
        return;
      }

      if (camRef.current) {
        stopCamera(camRef.current);
      }
      camRef.current = c;

      if (videoRef.current) {
        videoRef.current.srcObject = c.stream;
        await videoRef.current.play();
      }

      const devices = await listCameras();
      if (mountedRef.current) {
        if (devices.length > 0) {
          setHasMultipleCameras(devices.length > 1);
        }
        setCameraReady(true);
        setStatus('Kamera siap');
        d({ type: 'error', value: null });
      }
    } catch (e) {
      if (!mountedRef.current) return;
      const mapped = mapCameraError(e);
      setCameraError(mapped);
      setCameraReady(false);
      setStatus('Gagal memuat kamera');
    }
  }, [d]);

  const switchCamera = async () => {
    if (countdown || !hasMultipleCameras) return;
    const nextFacing: Facing = s.facing === 'user' ? 'environment' : 'user';
    setSwitchError(null);

    try {
      const c = await openCamera(nextFacing);
      if (!mountedRef.current) {
        stopCamera(c);
        return;
      }
      if (camRef.current) {
        stopCamera(camRef.current);
      }
      camRef.current = c;
      if (videoRef.current) {
        videoRef.current.srcObject = c.stream;
        await videoRef.current.play();
      }
      d({ type: 'facing', value: nextFacing });
      setCameraReady(true);
      setStatus('Kamera siap');
    } catch {
      if (!mountedRef.current) return;
      setSwitchError('Kamera tidak dapat diganti. Kamera sebelumnya tetap digunakan.');
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    start();

    const handleVisibility = () => {
      if (document.hidden) {
        abortRef.current?.abort();
        setCountdown('');
        if (camRef.current) {
          stopCamera(camRef.current);
          camRef.current = null;
        }
        setCameraReady(false);
        setStatus('Kamera dijeda');
      } else if (mountedRef.current) {
        start();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      if (camRef.current) {
        stopCamera(camRef.current);
        camRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [start]);

  const take = async () => {
    if (!videoRef.current || countdown || !cameraReady) return;

    setCaptureError(null);
    setSwitchError(null);
    const controller = new AbortController();
    abortRef.current = controller;
    const seconds = stateRef.current.countdownSeconds;
    setCountdown(seconds);

    try {
      await runCountdown(
        (e) => {
          if (!mountedRef.current) return;
          if (e === 'captured') {
            setCountdown('Cekrek!');
            setFlash(true);
            setTimeout(() => {
              if (mountedRef.current) setFlash(false);
            }, 180);
          } else {
            setCountdown(e);
          }
        },
        controller.signal,
        seconds,
      );

      if (controller.signal.aborted || !mountedRef.current || !videoRef.current) {
        return;
      }

      const latest = stateRef.current;
      const p = await captureFrame(videoRef.current, latest.facing === 'user');
      if (controller.signal.aborted || !mountedRef.current) return;

      const targetSlot = latest.activeSlot ?? latest.slots.findIndex((v) => !v);
      const currentSlot = targetSlot < 0 ? 0 : targetSlot;

      const photoAction = { type: 'photo' as const, slot: currentSlot, photo: p };
      const nextState = reducer(latest, photoAction);
      d(photoAction);

      if (complete(nextState)) {
        if (camRef.current) {
          stopCamera(camRef.current);
          camRef.current = null;
        }
        nav('preview', nextState);
      } else {
        const filled = nextState.slots.filter(Boolean).length;
        setStatus(`Foto ${Math.min(filled + 1, nextState.shotCount)} siap diambil`);
        setCountdown('');
      }
    } catch {
      if (!controller.signal.aborted && mountedRef.current) {
        setCountdown('');
        setCaptureError('Foto belum berhasil diambil. Coba lagi.');
        setStatus('Gagal mengambil foto');
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  };

  const leaveToHome = () => {
    if (s.slots.some(Boolean)) {
      setConfirmAction('leave');
    } else {
      abortRef.current?.abort();
      if (camRef.current) {
        stopCamera(camRef.current);
        camRef.current = null;
      }
      nav('home');
    }
  };

  const handleConfirm = () => {
    const action = confirmAction;
    setConfirmAction(null);
    abortRef.current?.abort();
    if (camRef.current) {
      stopCamera(camRef.current);
      camRef.current = null;
    }
    if (action === 'restart' || action === 'leave') {
      d({ type: 'restart' });
      nav('home');
    }
  };

  const filledCount = s.slots.filter(Boolean).length;
  const activeSlotNum = s.activeSlot !== null ? s.activeSlot + 1 : Math.min(filledCount + 1, s.shotCount);
  const progressLabel =
    s.activeSlot !== null
      ? `Mengambil ulang foto ke-${activeSlotNum} dari ${s.shotCount}`
      : s.mode === 'strip'
        ? `Foto ${activeSlotNum} dari ${s.shotCount}`
        : 'Foto 1 dari 1';

  return (
    <section className="capture-view fade-in">
      <div className="top-bar">
        <button type="button" className="secondary" onClick={leaveToHome}>
          ← Beranda
        </button>
        <h1 className="sr-only">Pengambilan Foto</h1>
        <span className={`status-badge ${cameraReady ? 'ready' : cameraError ? 'error' : ''}`} role="status">
          <span className="status-dot" aria-hidden="true" />
          <span>{status}</span>
        </span>
        <div className="top-actions">
          <button
            type="button"
            className={`secondary ${showGrid ? 'active-chip' : ''}`}
            aria-pressed={showGrid}
            onClick={() => setShowGrid((g) => !g)}
          >
            Grid
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => d({ type: 'countdown', seconds: s.countdownSeconds === 3 ? 5 : 3 })}
            disabled={!!countdown}
            title="Ubah durasi hitungan mundur"
          >
            Timer {s.countdownSeconds}d
          </button>
          <button
            type="button"
            className="secondary"
            onClick={switchCamera}
            disabled={!hasMultipleCameras || !!countdown || !!cameraError}
            title={!hasMultipleCameras ? 'Hanya satu kamera terdeteksi' : 'Ganti kamera depan/belakang'}
          >
            <SwitchCameraIcon size={18} />
            <span>Ganti Kamera</span>
          </button>
          <button type="button" className="danger-text" onClick={() => setConfirmAction('restart')}>
            Mulai ulang
          </button>
        </div>
      </div>

      {switchError && (
        <div className="inline-alert" role="alert">
          <span>{switchError}</span>
          <div className="inline-alert-actions">
            <button type="button" className="secondary" onClick={switchCamera}>
              Coba lagi
            </button>
            <button type="button" className="secondary" onClick={() => setSwitchError(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className={`video-container ${flash ? 'flash' : ''}`}>
        <video
          ref={videoRef}
          className={s.facing === 'user' ? 'mirrored' : undefined}
          playsInline
          muted
          autoPlay
          aria-label="Pratinjau kamera"
        />

        {cameraReady && !cameraError && !captureError && (
          <>
            <div className="viewfinder-guides" aria-hidden="true">
              <span className="corner tl" />
              <span className="corner tr" />
              <span className="corner bl" />
              <span className="corner br" />
            </div>
            {showGrid && (
              <div className="viewfinder-grid" aria-hidden="true">
                <span className="grid-v1" />
                <span className="grid-v2" />
                <span className="grid-h1" />
                <span className="grid-h2" />
              </div>
            )}
          </>
        )}

        {countdown !== '' && (
          <div className="countdown-overlay" aria-live="assertive">
            <span>{countdown}</span>
          </div>
        )}

        {cameraError && (
          <div className="error-overlay" role="alert">
            <p>{cameraError.message}</p>
            <div className="error-actions">
              {cameraError.kind !== 'no-camera' && (
                <button type="button" className="primary" onClick={() => start()}>
                  Coba lagi
                </button>
              )}
              <button type="button" className="secondary" onClick={() => nav('home')}>
                Kembali ke Beranda
              </button>
            </div>
          </div>
        )}

        {captureError && !cameraError && (
          <div className="error-overlay" role="alert">
            <p>{captureError}</p>
            <div className="error-actions">
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setCaptureError(null);
                  setStatus('Kamera siap');
                }}
              >
                Coba lagi slot
              </button>
              <button type="button" className="secondary" onClick={() => setConfirmAction('restart')}>
                Mulai ulang
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="capture-controls">
        <div className="progress-row">
          <p className="progress-text" aria-live="polite">
            {progressLabel}
          </p>
          {s.mode === 'strip' && (
            <div className="shot-dots" aria-hidden="true">
              {s.slots.map((slot, idx) => {
                const isCurrent = s.activeSlot !== null ? s.activeSlot === idx : !slot && idx === filledCount;
                return (
                  <span
                    key={idx}
                    className={`shot-dot ${slot ? 'filled' : ''} ${isCurrent ? 'current' : ''}`}
                  />
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          className="primary big capture-btn"
          onClick={take}
          disabled={!!countdown || !cameraReady || !!cameraError || !!captureError}
        >
          <CameraIcon size={22} />
          <span>{countdown ? 'Mengambil…' : 'Ambil foto'}</span>
        </button>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'leave' ? 'Batalkan sesi foto?' : 'Mulai ulang sesi?'}
        description="Foto yang sudah diambil pada sesi ini akan hilang."
        cancelLabel="Tetap mengambil"
        confirmLabel={confirmAction === 'leave' ? 'Batalkan dan kembali' : 'Mulai ulang'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
      />
    </section>
  );
};
