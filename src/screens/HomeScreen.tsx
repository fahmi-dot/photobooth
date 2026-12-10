import React from 'react';
import { reducer } from '../domain/session';
import type { SessionState } from '../domain/types';

interface Props {
  s: SessionState;
  d: React.Dispatch<any>;
  nav: (screen: SessionState['screen']) => void;
  fullscreen: () => void;
  fullStatus: string;
}

export const HomeScreen: React.FC<Props> = ({ s, d, nav, fullscreen, fullStatus }) => {
  return (
    <section className="card hero fade-in">
      <div className="hero-header">
        <h1>Yuk, buat foto seru!</h1>
        <p className="privacy">Foto tersimpan di perangkat ini; tidak diunggah.</p>
      </div>

      <ol className="steps-hint" aria-label="Panduan langkah">
        <li><span>1</span> Pilih mode</li>
        <li><span>2</span> Atur kamera</li>
        <li><span>3</span> Tekan mulai</li>
      </ol>

      <fieldset className="group">
        <legend>1. Pilih mode foto</legend>
        <div className="options" role="radiogroup" aria-label="Mode foto">
          <label className={s.mode === 'single' ? 'selected tile-label' : 'tile-label'}>
            <input type="radio" name="mode" checked={s.mode === 'single'} onChange={() => d({ type: 'mode', mode: 'single' })} />
            <span>Foto tunggal</span>
          </label>
          <label className={s.mode === 'strip' ? 'selected tile-label' : 'tile-label'}>
            <input type="radio" name="mode" checked={s.mode === 'strip'} onChange={() => d({ type: 'mode', mode: 'strip' })} />
            <span>Strip foto</span>
          </label>
        </div>
      </fieldset>

      {s.mode === 'strip' && (
        <fieldset className="group">
          <legend>Jumlah foto</legend>
          <div className="options" role="radiogroup" aria-label="Jumlah foto">
            <label className={s.shotCount === 3 ? 'selected tile-label' : 'tile-label'}>
              <input type="radio" name="shot-count" checked={s.shotCount === 3} onChange={() => d({ type: 'count', count: 3 })} />
              <span>3 foto</span>
            </label>
            <label className={s.shotCount === 4 ? 'selected tile-label' : 'tile-label'}>
              <input type="radio" name="shot-count" checked={s.shotCount === 4} onChange={() => d({ type: 'count', count: 4 })} />
              <span>4 foto</span>
            </label>
          </div>
        </fieldset>
      )}

      <fieldset className="group">
        <legend>2. Atur kamera &amp; layar</legend>
        <div className="options">
          <label className="select-label">
            <span>Kamera:</span>
            <select value={s.facing} onChange={(e) => d({ type: 'facing', value: e.target.value as any })}>
              <option value="user">Kamera Depan</option>
              <option value="environment">Kamera Belakang</option>
            </select>
          </label>
          <button className="secondary" onClick={fullscreen}>Layar penuh</button>
        </div>
        {fullStatus && <p role="status" className="status-msg">{fullStatus}</p>}
        <small className="camera-hint">Kamera dipakai saat memotret</small>
      </fieldset>

      <div className="action-footer">
        <button className="primary big" onClick={() => nav('capture')}>
          Mulai foto
        </button>
      </div>
    </section>
  );
};
