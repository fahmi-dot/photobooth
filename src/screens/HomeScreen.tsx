import React, { useEffect, useState } from 'react';
import { listCameras } from '../domain/camera';
import type { Action } from '../domain/session';
import type { SessionState } from '../domain/types';
import type { FullscreenNotice } from '../main';
import {
  AlertIcon,
  CameraIcon,
  FullscreenIcon,
  LockIcon,
  SingleFrameIcon,
  StripFrameIcon,
  TimerIcon,
  UsersIcon,
} from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
  fullscreen: () => void;
  isFullscreen: boolean;
  fullNotice?: FullscreenNotice;
  clearFullNotice?: () => void;
  fullStatus?: string;
}

export const HomeScreen: React.FC<Props> = ({
  s,
  d,
  nav,
  fullscreen,
  isFullscreen,
  fullNotice,
  clearFullNotice,
  fullStatus,
}) => {
  const [singleDeviceOnly, setSingleDeviceOnly] = useState(false);

  useEffect(() => {
    let active = true;
    listCameras().then((devices) => {
      if (!active) return;
      if (devices.length === 1 && devices[0].deviceId !== '') {
        setSingleDeviceOnly(true);
      } else {
        setSingleDeviceOnly(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const notice: FullscreenNotice =
    fullNotice ?? (fullStatus ? { kind: 'info', message: fullStatus } : null);

  return (
    <section className="home-studio fade-in">
      <div className="card hero-studio-card">
        <div className="hero-banner studio-hero-banner">
          <div className="hero-header">
            <div className="hero-badge" aria-hidden="true">
              <img src="/logo/logo-dark.png" alt="" />
            </div>
            <div className="hero-copy">
              <span className="hero-kicker">
                <span className="ready-lamp" role="img" aria-label="Siap foto" />
                <span>Studio Foto OUR.SHOOTS</span>
              </span>
              <h1>Yuk, buat foto seru!</h1>
              <p className="hero-lead">
                Pose solo, strip ala photobox, atau bareng jarak jauh.
              </p>
              <p className="privacy">
                <LockIcon size={14} />
                <span>Foto hanya tersimpan di perangkat ini (tidak diunggah).</span>
              </p>
            </div>
          </div>

          <div className="hero-showcase" aria-hidden="true">
            <div className="showcase-card back">
              <div className="showcase-tape" />
              <div className="showcase-photo p1" />
              <div className="showcase-photo p2" />
            </div>
            <div className="showcase-card front">
              <div className="showcase-film-holes left">
                <span /><span /><span />
              </div>
              <div className="showcase-film-holes right">
                <span /><span /><span />
              </div>
              <div className="showcase-photo p3" />
              <span className="showcase-tag">★ 35MM</span>
            </div>
          </div>
        </div>

        {/* <div className="feature-pills" aria-label="Fitur studio">
          <span className="feature-pill">12 Filter Warna</span>
          <span className="feature-pill">9 Overlay Menimpa Foto</span>
          <span className="feature-pill">Stiker Geser Bebas</span>
          <span className="feature-pill">Mode LDR Real-Time</span>
        </div> */}

        <fieldset className="group">
          <legend>Pilih mode sesi</legend>
          <div className="options mode-options" role="radiogroup" aria-label="Mode foto">
            <label className={s.mode === 'single' ? 'selected tile-label mode-card' : 'tile-label mode-card'}>
              <input
                type="radio"
                name="mode"
                checked={s.mode === 'single'}
                onChange={() => d({ type: 'mode', mode: 'single' })}
              />
              <span className="tile-icon">
                <SingleFrameIcon size={24} />
              </span>
              <span className="tile-copy">
                <strong>Foto tunggal</strong>
                <small>1 pose berbingkai</small>
              </span>
            </label>
            <label className={s.mode === 'strip' && !s.ldrMerge ? 'selected tile-label mode-card' : 'tile-label mode-card'}>
              <input
                type="radio"
                name="mode"
                checked={s.mode === 'strip' && !s.ldrMerge}
                onChange={() => d({ type: 'mode', mode: 'strip' })}
              />
              <span className="tile-icon">
                <StripFrameIcon size={24} />
              </span>
              <span className="tile-copy">
                <strong>Strip foto</strong>
                <small>3 atau 4 pose berurutan</small>
              </span>
            </label>
            <label className={s.mode === 'ldr' && !s.ldrMerge ? 'selected tile-label mode-card' : 'tile-label mode-card'}>
              <input
                type="radio"
                name="mode"
                checked={s.mode === 'ldr' && !s.ldrMerge}
                onChange={() => d({ type: 'mode', mode: 'ldr' })}
              />
              <span className="tile-icon">
                <UsersIcon size={24} />
              </span>
              <span className="tile-copy">
                <strong>Photobooth LDR</strong>
                <small>Foto bareng jarak jauh</small>
              </span>
            </label>
            <label className={s.ldrMerge ? 'selected tile-label mode-card' : 'tile-label mode-card'}>
              <input
                type="radio"
                name="mode"
                checked={s.ldrMerge}
                onChange={() => {
                  d({ type: 'mode', mode: 'ldr' });
                  d({ type: 'ldrMerge', on: true });
                }}
              />
              <span className="tile-icon">
                <UsersIcon size={24} />
              </span>
              <span className="tile-copy">
                <strong>LDR Together</strong>
                <small>Foto berdua dalam satu frame</small>
              </span>
            </label>
          </div>
        </fieldset>

        {s.mode === 'strip' && !s.ldrMerge && (
          <fieldset className="group">
            <legend>Jumlah pose dalam strip</legend>
            <div className="options count-options" role="radiogroup" aria-label="Jumlah foto">
              <label className={s.shotCount === 3 ? 'selected tile-label compact' : 'tile-label compact'}>
                <input
                  type="radio"
                  name="shot-count"
                  checked={s.shotCount === 3}
                  onChange={() => d({ type: 'count', count: 3 })}
                />
                <span className="tile-copy">
                  <strong>3 foto</strong>
                  <small>Strip ringkas &amp; cepat</small>
                </span>
              </label>
              <label className={s.shotCount === 4 ? 'selected tile-label compact' : 'tile-label compact'}>
                <input
                  type="radio"
                  name="shot-count"
                  checked={s.shotCount === 4}
                  onChange={() => d({ type: 'count', count: 4 })}
                />
                <span className="tile-copy">
                  <strong>4 foto</strong>
                  <small>Strip klasik penuh</small>
                </span>
              </label>
            </div>
          </fieldset>
        )}

        {s.mode === 'strip' && !s.ldrMerge && s.shotCount === 4 && (
          <fieldset className="group">
            <legend>Tata letak</legend>
            <div className="options count-options" role="radiogroup" aria-label="Tata letak">
              <label className={s.layout === 'strip' ? 'selected tile-label compact' : 'tile-label compact'}>
                <input
                  type="radio"
                  name="layout"
                  checked={s.layout === 'strip'}
                  onChange={() => d({ type: 'layout', value: 'strip' })}
                />
                <span className="tile-copy">
                  <strong>Strip vertikal</strong>
                  <small>4 foto bersusun ke bawah</small>
                </span>
              </label>
              <label className={s.layout === 'grid' ? 'selected tile-label compact' : 'tile-label compact'}>
                <input
                  type="radio"
                  name="layout"
                  checked={s.layout === 'grid'}
                  onChange={() => d({ type: 'layout', value: 'grid' })}
                />
                <span className="tile-copy">
                  <strong>Kolase 2x2</strong>
                  <small>4 foto dalam kotak</small>
                </span>
              </label>
            </div>
          </fieldset>
        )}

        <fieldset className="group">
          <legend>Pengaturan kamera &amp; timer</legend>
          <div className="studio-setup-grid">
            {!singleDeviceOnly && (
              <div className="segmented-field">
                <span className="segmented-label">Kamera</span>
                <div className="segmented-control" role="group" aria-label="Pilih kamera">
                  <button
                    type="button"
                    className={`seg-btn ${s.facing === 'user' ? 'active' : ''}`}
                    aria-pressed={s.facing === 'user'}
                    onClick={() => d({ type: 'facing', value: 'user' })}
                  >
                    Depan
                  </button>
                  <button
                    type="button"
                    className={`seg-btn ${s.facing === 'environment' ? 'active' : ''}`}
                    aria-pressed={s.facing === 'environment'}
                    onClick={() => d({ type: 'facing', value: 'environment' })}
                  >
                    Belakang
                  </button>
                </div>
              </div>
            )}

            <div className="segmented-field">
              <span className="segmented-label">
                <TimerIcon size={15} />
                <span>Timer</span>
              </span>
              <div className="segmented-control" role="group" aria-label="Pilih durasi timer">
                <button
                  type="button"
                  className={`seg-btn ${s.countdownSeconds === 3 ? 'active' : ''}`}
                  aria-pressed={s.countdownSeconds === 3}
                  onClick={() => d({ type: 'countdown', seconds: 3 })}
                >
                  3 detik
                </button>
                <button
                  type="button"
                  className={`seg-btn ${s.countdownSeconds === 5 ? 'active' : ''}`}
                  aria-pressed={s.countdownSeconds === 5}
                  onClick={() => d({ type: 'countdown', seconds: 5 })}
                >
                  5 detik
                </button>
              </div>
            </div>

            <div className="segmented-field">
              <span className="segmented-label">Mirror</span>
              <div className="segmented-control" role="group" aria-label="Mirror kamera">
                <button
                  type="button"
                  className={`seg-btn ${s.mirror ? 'active' : ''}`}
                  aria-pressed={s.mirror}
                  onClick={() => d({ type: 'mirror', on: true })}
                >
                  Aktif
                </button>
                <button
                  type="button"
                  className={`seg-btn ${!s.mirror ? 'active' : ''}`}
                  aria-pressed={!s.mirror}
                  onClick={() => d({ type: 'mirror', on: false })}
                >
                  Mati
                </button>
              </div>
            </div>

            <button
              type="button"
              className="secondary fullscreen-btn"
              aria-pressed={isFullscreen}
              onClick={fullscreen}
            >
              <FullscreenIcon size={18} />
              <span>{isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}</span>
            </button>
          </div>

          {notice && notice.kind === 'error' && (
            <div className="inline-alert info" role="status">
              <span className="inline-alert-text">
                <AlertIcon size={18} />
                <span>{notice.message}</span>
              </span>
              {clearFullNotice && (
                <button type="button" className="secondary" onClick={clearFullNotice}>
                  Tutup
                </button>
              )}
            </div>
          )}

          {notice && notice.kind === 'info' && (
            <p role="status" className="status-msg">
              {notice.message}
            </p>
          )}

          <small className="camera-hint">
            {singleDeviceOnly
              ? '1 kamera terdeteksi — kamera hanya aktif saat sesi foto berlangsung.'
              : 'Kamera hanya aktif saat sesi foto berlangsung.'}
          </small>
        </fieldset>

        <div className="action-footer sticky-mobile-cta">
          <button
            type="button"
            className="primary big cta-glow"
            onClick={() => nav(s.mode === 'ldr' || s.ldrMerge ? 'ldr' : 'capture')}
          >
            {s.mode === 'ldr' || s.ldrMerge ? <UsersIcon size={20} /> : <CameraIcon size={20} />}
            <span>{s.mode === 'ldr' || s.ldrMerge ? 'Mulai foto LDR' : 'Mulai foto'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
