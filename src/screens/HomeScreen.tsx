import React, { useEffect, useState } from 'react';
import { listCameras } from '../domain/camera';
import type { Action } from '../domain/session';
import type { SessionState } from '../domain/types';
import { LdrArt, SingleArt, StripArt } from '../components/ModeArt';
import {
  CameraIcon,
  LockIcon,
  UsersIcon,
} from '../components/Icons';

const MODES: { id: SessionState['mode']; title: string; sub: string; points: string[]; Art: () => React.ReactElement }[] = [
  { id: 'single', title: 'Foto tunggal', sub: '1 pose berbingkai', points: ['Cepat, sekali jepret', 'Pas untuk foto profil'], Art: SingleArt },
  { id: 'strip', title: 'Strip foto', sub: '3 atau 4 pose berurutan', points: ['Ala photobox', 'Strip atau kolase 2x2'], Art: StripArt },
  { id: 'ldr', title: 'Photobooth LDR', sub: 'Foto bareng jarak jauh', points: ['Video langsung berdua', 'Cukup bagikan kode room'], Art: LdrArt },
];

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
}

export const HomeScreen: React.FC<Props> = ({
  s,
  d,
  nav,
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
            {MODES.map((m) => (
              <label key={m.id} className={s.mode === m.id ? 'selected tile-label mode-card' : 'tile-label mode-card'}>
                <input type="radio" name="mode" checked={s.mode === m.id} onChange={() => d({ type: 'mode', mode: m.id })} />
                <span className="mode-art">
                  <m.Art />
                </span>
                <span className="mode-body">
                  <strong>{m.title}</strong>
                  <small>{m.sub}</small>
                  <ul className="mode-points">
                    {m.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        {s.mode === 'strip' && (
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

        {s.mode === 'strip' && s.shotCount === 4 && (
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

        {!singleDeviceOnly && (
          <fieldset className="group">
            <legend>Kamera</legend>
            <div className="studio-setup-grid">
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
            </div>
          </fieldset>
        )}

        <small className="camera-hint">
          {singleDeviceOnly
            ? '1 kamera terdeteksi — kamera hanya aktif saat sesi foto berlangsung.'
            : 'Kamera hanya aktif saat sesi foto berlangsung.'}
        </small>

        <div className="action-footer sticky-mobile-cta">
          <button
            type="button"
            className="primary big cta-glow"
            onClick={() => nav(s.mode === 'ldr' ? 'ldr' : 'capture')}
          >
            {s.mode === 'ldr' ? <UsersIcon size={20} /> : <CameraIcon size={20} />}
            <span>{s.mode === 'ldr' ? 'Mulai foto LDR' : 'Mulai foto'}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
