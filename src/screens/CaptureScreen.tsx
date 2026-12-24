import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MirrorSwitch } from '../components/MirrorSwitch';
import { captureFrame, listCameras, mapCameraError, openCamera, stopCamera } from '../domain/camera';
import type { CameraErrorState } from '../domain/camera';
import { runCountdown } from '../domain/countdown';
import { complete, reducer } from '../domain/session';
import type { Action } from '../domain/session';
import type { Facing, PhotoSlot, SessionState } from '../domain/types';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AlertIcon, CameraIcon, CloseIcon, GridIcon, TimerIcon } from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

const MiniCapturedThumb: React.FC<{ slot: PhotoSlot | null; index: number; isCurrent: boolean }> = ({
  slot,
  index,
  isCurrent,
}) => {
  const [url, setUrl] = useState('');

  useEffect(() => {
    if (!slot) {
      setUrl('');
      return;
    }
    const objUrl = URL.createObjectURL(slot.blob);
    setUrl(objUrl);
    return () => {
      URL.revokeObjectURL(objUrl);
    };
  }, [slot]);

  return (
    <div className={`live-strip-slot ${slot ? 'filled' : ''} ${isCurrent ? 'current' : ''}`}>
      {url && <img src={url} alt={`Pose ${index + 1}`} />}
      <span className="frame-no">#{String(index + 1).padStart(2, '0')}</span>
    </div>
  );
};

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
  const [shotAnnouncement, setShotAnnouncement] = useState('');
  /** the shot just taken, waiting for Lanjut (keep) or Ulang (retake) */
  const [pending, setPending] = useState<{ slot: number; photo: PhotoSlot } | null>(null);
  const [pendingUrl, setPendingUrl] = useState('');

  useEffect(() => {
    if (!pending) {
      setPendingUrl('');
      return;
    }
    const url = URL.createObjectURL(pending.photo.blob);
    setPendingUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [pending]);

  /** bumped by every camera open and by unmount, so a slower, superseded open (StrictMode's double
   * effect, a quick tab switch) can neither replace the live stream nor report its interrupted play() */
  const openIdRef = useRef(0);
  // latest dispatch, so a new d from the parent never reopens the camera
  const dRef = useRef(d);
  dRef.current = d;

  const start = useCallback(async (facing: Facing = stateRef.current.facing) => {
    const id = ++openIdRef.current;
    const stale = () => id !== openIdRef.current || !mountedRef.current;
    setCameraError(null);
    setCaptureError(null);
    setCameraReady(false);
    setStatus('Menyiapkan kamera…');

    try {
      const c = await openCamera(facing);
      if (stale()) {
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
      if (!stale()) {
        if (devices.length > 0) {
          setHasMultipleCameras(devices.length > 1);
        }
        setCameraReady(true);
        setStatus('Kamera siap');
        dRef.current({ type: 'error', value: null });
      }
    } catch (e) {
      if (stale()) return;
      const mapped = mapCameraError(e);
      setCameraError(mapped);
      setCameraReady(false);
      setStatus('Gagal memuat kamera');
    }
  }, []);

  const selectFacing = async (nextFacing: Facing) => {
    if (countdown || !hasMultipleCameras || nextFacing === s.facing) return;
    setSwitchError(null);
    const id = ++openIdRef.current;

    try {
      const c = await openCamera(nextFacing);
      if (id !== openIdRef.current || !mountedRef.current) {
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
      if (id !== openIdRef.current || !mountedRef.current) return;
      setSwitchError('Kamera tidak dapat diganti. Kamera sebelumnya tetap digunakan.');
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    start();

    const handleVisibility = () => {
      if (document.hidden) {
        openIdRef.current++;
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
      openIdRef.current++;
      abortRef.current?.abort();
      if (camRef.current) {
        stopCamera(camRef.current);
        camRef.current = null;
      }
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [start]);

  const cancelCountdown = () => {
    abortRef.current?.abort();
    setCountdown('');
    setShotAnnouncement('Pengambilan foto dibatalkan.');
    setStatus('Kamera siap');
  };

  const take = async () => {
    if (!videoRef.current || countdown || !cameraReady || pending) return;

    setCaptureError(null);
    setSwitchError(null);
    setShotAnnouncement('');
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
      const p = await captureFrame(videoRef.current, latest.mirror);
      if (controller.signal.aborted || !mountedRef.current) return;

      const targetSlot = latest.activeSlot ?? latest.slots.findIndex((v) => !v);
      const currentSlot = targetSlot < 0 ? 0 : targetSlot;

      setPending({ slot: currentSlot, photo: p });
      setCountdown('');
      setStatus('Cek hasil foto');
      setShotAnnouncement('Foto diambil. Lanjut atau ulang?');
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

  const retake = () => {
    setPending(null);
    setShotAnnouncement('Foto dibuang, silakan ambil ulang.');
    setStatus('Kamera siap');
  };

  const keep = () => {
    if (!pending) return;
    const photoAction = { type: 'photo' as const, slot: pending.slot, photo: pending.photo };
    const nextState = reducer(stateRef.current, photoAction);
    d(photoAction);
    setPending(null);
    setShotAnnouncement('Foto tersimpan');
    if (complete(nextState)) {
      if (camRef.current) {
        stopCamera(camRef.current);
        camRef.current = null;
      }
      nav('preview', nextState);
    } else {
      const filled = nextState.slots.filter(Boolean).length;
      setStatus(`Foto ${Math.min(filled + 1, nextState.shotCount)} siap diambil`);
    }
  };

  const keepLabel = (() => {
    if (!pending) return '';
    const next = reducer(s, { type: 'photo', slot: pending.slot, photo: pending.photo });
    return complete(next) ? 'Lanjut ke edit' : `Lanjut foto ${next.slots.findIndex((v) => !v) + 1}`;
  })();

  const leaveToHome = () => {
    if (s.slots.some(Boolean) || pending) {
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
          🡰 Kembali
        </button>
        <h1 className="capture-title">Pengambilan Foto</h1>
        <button type="button" className="danger-text" onClick={() => setConfirmAction('restart')}>
          Mulai ulang
        </button>
      </div>

      <div className="capture-meta-bar">
        <span className={`status-badge ${cameraReady ? 'ready' : cameraError || captureError ? 'error' : ''}`} role="status">
          <span className="status-dot" aria-hidden="true" />
          <span>{status}</span>
        </span>
        <div className="top-actions">
          <MirrorSwitch on={s.mirror} disabled={!!countdown} onChange={(on) => d({ type: 'mirror', on })} />
          <button
            type="button"
            className={`secondary ${showGrid ? 'active-chip' : ''}`}
            aria-pressed={showGrid}
            onClick={() => setShowGrid((g) => !g)}
          >
            <GridIcon size={16} />
            <span>Grid</span>
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => d({ type: 'countdown', seconds: s.countdownSeconds === 3 ? 5 : 3 })}
            disabled={!!countdown}
            title="Ubah durasi hitungan mundur"
          >
            <TimerIcon size={16} />
            <span>Timer {s.countdownSeconds}d</span>
          </button>
        </div>
      </div>

      {switchError && (
        <div className="inline-alert" role="alert">
          <span className="inline-alert-text">
            <AlertIcon size={18} />
            <span>{switchError}</span>
          </span>
          <div className="inline-alert-actions">
            <button
              type="button"
              className="secondary"
              onClick={() => selectFacing(s.facing === 'user' ? 'environment' : 'user')}
            >
              Coba lagi
            </button>
            <button type="button" className="secondary" onClick={() => setSwitchError(null)}>
              Tutup
            </button>
          </div>
        </div>
      )}

      <div className={`video-container studio-viewfinder ${flash ? 'flash' : ''}`}>
        <video
          ref={videoRef}
          className={s.mirror ? 'mirrored' : undefined}
          playsInline
          muted
          autoPlay
          aria-label="Pratinjau kamera"
        />

        {!cameraReady && !cameraError && !captureError && (
          <div className="camera-loading-overlay" role="status">
            <div className="camera-loading-icon" aria-hidden="true">
              <CameraIcon size={40} />
            </div>
            <p>Menyiapkan kamera…</p>
          </div>
        )}

        {cameraReady && !cameraError && !captureError && (
          <>
            <div className="viewfinder-hud" aria-hidden="true">
              <span className="hud-pill">{s.mirror ? 'MIRROR ON' : 'MIRROR OFF'}</span>
              <span className="hud-pill">{progressLabel}</span>
            </div>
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

        {flash && <div className="flash-overlay" aria-hidden="true" />}

        {pending && (
          <div className="shot-review" role="dialog" aria-label="Cek hasil foto">
            {pendingUrl && <img src={pendingUrl} alt="Foto yang baru diambil" />}
            <div className="shot-review-actions">
              <button type="button" className="secondary" onClick={retake}>
                Ulang
              </button>
              <button type="button" className="primary" onClick={keep}>
                {keepLabel}
              </button>
            </div>
          </div>
        )}

        {countdown !== '' && (
          <div className="countdown-overlay" aria-live="assertive">
            <div className="countdown-ring">
              <span key={countdown}>{countdown}</span>
              {typeof countdown === 'number' && (
                <small className="countdown-cue">{countdown === 1 ? 'Senyum!' : 'Siap pose…'}</small>
              )}
            </div>
          </div>
        )}

        {cameraError && (
          <div className="error-overlay" role="alert">
            <AlertIcon size={36} />
            <h2>{cameraError.title}</h2>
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
            <AlertIcon size={36} />
            <h2>Gagal mengambil foto</h2>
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

      <div className="capture-controls card">
        <div className="progress-row">
          <p className="progress-text" aria-live="polite">
            {progressLabel}
            {shotAnnouncement ? ` · ${shotAnnouncement}` : ''}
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

        {s.mode === 'strip' && (
          <div className="live-strip-tray" aria-label="Progres strip foto">
            {s.slots.map((slot, idx) => {
              const isCurrent = s.activeSlot !== null ? s.activeSlot === idx : !slot && idx === filledCount;
              return <MiniCapturedThumb key={idx} slot={slot} index={idx} isCurrent={isCurrent} />;
            })}
          </div>
        )}

        {hasMultipleCameras && !cameraError && (
          <div className="camera-facing-switch" role="group" aria-label="Pilih kamera">
            <button
              type="button"
              className={`secondary ${s.facing === 'user' ? 'active-chip' : ''}`}
              aria-pressed={s.facing === 'user'}
              disabled={!!countdown}
              onClick={() => selectFacing('user')}
            >
              Kamera depan
            </button>
            <button
              type="button"
              className={`secondary ${s.facing === 'environment' ? 'active-chip' : ''}`}
              aria-pressed={s.facing === 'environment'}
              disabled={!!countdown}
              onClick={() => selectFacing('environment')}
            >
              Kamera belakang
            </button>
          </div>
        )}

        <div className="shutter-actions">
          <button
            type="button"
            className="primary big capture-btn shutter-pill"
            onClick={take}
            disabled={!!countdown || !cameraReady || !!cameraError || !!captureError || !!pending}
          >
            <CameraIcon size={22} />
            <span>{countdown ? 'Mengambil…' : 'Ambil foto'}</span>
          </button>
          {countdown !== '' && (
            <button type="button" className="secondary cancel-shot-btn" onClick={cancelCountdown}>
              <CloseIcon size={18} />
              <span>Batalkan</span>
            </button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmAction !== null}
        title={confirmAction === 'leave' ? 'Batalkan sesi?' : 'Mulai ulang sesi?'}
        description="Foto yang sudah diambil pada sesi ini akan hilang."
        cancelLabel="Tetap mengambil"
        confirmLabel={confirmAction === 'leave' ? 'Batalkan dan kembali' : 'Mulai ulang'}
        onCancel={() => setConfirmAction(null)}
        onConfirm={handleConfirm}
      />
    </section>
  );
};
