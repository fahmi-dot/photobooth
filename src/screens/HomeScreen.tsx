import React from 'react';
import type { Action } from '../domain/session';
import type { SessionState } from '../domain/types';
import {
  CameraIcon,
  FullscreenIcon,
  LockIcon,
  SingleFrameIcon,
  StripFrameIcon,
} from '../components/Icons';

interface Props {
  s: SessionState;
  d: React.Dispatch<Action>;
  nav: (screen: SessionState['screen'], routeState?: SessionState) => void;
  fullscreen: () => void;
  isFullscreen: boolean;
  fullStatus: string;
}

export const HomeScreen: React.FC<Props> = ({
  s,
  d,
  nav,
  fullscreen,
  isFullscreen,
  fullStatus,
}) => {
  return (
    <section className="card hero fade-in">
      <div className="hero-banner">
        <div className="hero-header">
          <div className="hero-badge" aria-hidden="true">
            <CameraIcon size={30} />
          </div>
          <div>
            <span className="hero-kicker">Studio Foto Instan</span>
            <h1>Yuk, buat foto seru!</h1>
            <p className="privacy">
              <LockIcon size={15} />
              <span>Foto tersimpan di perangkat ini; tidak diunggah.</span>
            </p>
          </div>
        </div>
        <div className="hero-deco" aria-hidden="true">
          <div className="deco-strip">
            <span />
            <span />
            <span />
          </div>
        </div>
      </div>

      <ol className="steps-hint" aria-label="Panduan langkah">
        <li>
          <span className="hint-num">1</span>
          <span>Pilih mode</span>
        </li>
        <li>
          <span className="hint-num">2</span>
          <span>Atur kamera</span>
        </li>
        <li>
          <span className="hint-num">3</span>
          <span>Tekan mulai</span>
        </li>
      </ol>

      <fieldset className="group">
        <legend>1. Pilih mode foto</legend>
        <div className="options mode-options" role="radiogroup" aria-label="Mode foto">
          <label className={s.mode === 'single' ? 'selected tile-label' : 'tile-label'}>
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
              <small>1 foto berbingkai + stiker</small>
            </span>
          </label>
          <label className={s.mode === 'strip' ? 'selected tile-label' : 'tile-label'}>
            <input
              type="radio"
              name="mode"
              checked={s.mode === 'strip'}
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
        </div>
      </fieldset>

      {s.mode === 'strip' && (
        <fieldset className="group">
          <legend>Jumlah foto</legend>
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
                <small>Strip ringkas</small>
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

      <fieldset className="group">
        <legend>2. Atur kamera, timer &amp; layar</legend>
        <div className="setup-row">
          <label className="select-label">
            <span>Kamera</span>
            <select
              value={s.facing}
              onChange={(e) => d({ type: 'facing', value: e.target.value as 'user' | 'environment' })}
            >
              <option value="user">Kamera Depan</option>
              <option value="environment">Kamera Belakang</option>
            </select>
          </label>
          <label className="select-label">
            <span>Timer</span>
            <select
              value={s.countdownSeconds}
              onChange={(e) => d({ type: 'countdown', seconds: Number(e.target.value) as 3 | 5 })}
            >
              <option value={3}>3 detik</option>
              <option value={5}>5 detik</option>
            </select>
          </label>
          <button type="button" className="secondary fullscreen-btn" onClick={fullscreen}>
            <FullscreenIcon size={18} />
            <span>{isFullscreen ? 'Keluar layar penuh' : 'Layar penuh'}</span>
          </button>
        </div>
        {fullStatus && (
          <p role="status" className="status-msg">
            {fullStatus}
          </p>
        )}
        <small className="camera-hint">Kamera hanya dipakai saat memotret.</small>
      </fieldset>

      <div className="action-footer">
        <button type="button" className="primary big cta-glow" onClick={() => nav('capture')}>
          <CameraIcon size={20} />
          <span>Mulai foto</span>
        </button>
      </div>
    </section>
  );
};
