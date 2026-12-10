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
      <h1>Ambil foto seru, langsung di perangkat</h1>
      <p>Foto tersimpan di perangkat ini.</p>
      <ol className="steps-hint"><li>Pilih mode</li><li>Atur kamera</li><li>Mulai foto</li></ol>

      <fieldset className="group">
        <legend>Mode foto</legend>
        <div className="options" role="radiogroup" aria-label="Mode foto">
          <label className={s.mode === 'single' ? 'selected' : ''}>
            <input type="radio" name="mode" checked={s.mode === 'single'} onChange={() => d({ type: 'mode', mode: 'single' })} />
            Foto tunggal
          </label>
          <label className={s.mode === 'strip' ? 'selected' : ''}>
            <input type="radio" name="mode" checked={s.mode === 'strip'} onChange={() => d({ type: 'mode', mode: 'strip' })} />
            Strip foto
          </label>
        </div>
      </fieldset>

      {s.mode === 'strip' && (
        <fieldset className="group">
          <legend>Jumlah foto</legend>
          <div className="options" role="radiogroup" aria-label="Jumlah foto">
            <label className={s.shotCount === 3 ? 'selected' : ''}>
              <input type="radio" name="shot-count" checked={s.shotCount === 3} onChange={() => d({ type: 'count', count: 3 })} />
              3 foto
            </label>
            <label className={s.shotCount === 4 ? 'selected' : ''}>
              <input type="radio" name="shot-count" checked={s.shotCount === 4} onChange={() => d({ type: 'count', count: 4 })} />
              4 foto
            </label>
          </div>
        </fieldset>
      )}

      <div className="actions-home">
        <button className="secondary" onClick={fullscreen}>Layar penuh</button>
        {fullStatus && <p role="status" className="status-msg">{fullStatus}</p>}
      </div>

      <p className="privacy">Foto tersimpan di perangkat ini.</p>
      
      <button className="primary big" onClick={() => nav('capture')}>
        Mulai foto
      </button>
    </section>
  );
};
