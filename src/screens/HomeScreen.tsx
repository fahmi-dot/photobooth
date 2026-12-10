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
      <p>Foto diproses di perangkat ini dan tidak diunggah.</p>

      <fieldset className="group">
        <legend>Mode foto</legend>
        <div className="options">
          <button 
            className={s.mode === 'single' ? 'selected' : ''} 
            onClick={() => d({ type: 'mode', mode: 'single' })}
            aria-pressed={s.mode === 'single'}
          >
            Foto tunggal
          </button>
          <button 
            className={s.mode === 'strip' ? 'selected' : ''} 
            onClick={() => d({ type: 'mode', mode: 'strip' })}
            aria-pressed={s.mode === 'strip'}
          >
            Strip foto
          </button>
        </div>
      </fieldset>

      {s.mode === 'strip' && (
        <fieldset className="group">
          <legend>Jumlah foto</legend>
          <div className="options">
            <button 
              className={s.shotCount === 3 ? 'selected' : ''} 
              onClick={() => d({ type: 'count', count: 3 })}
              aria-pressed={s.shotCount === 3}
            >
              3 foto
            </button>
            <button 
              className={s.shotCount === 4 ? 'selected' : ''} 
              onClick={() => d({ type: 'count', count: 4 })}
              aria-pressed={s.shotCount === 4}
            >
              4 foto
            </button>
          </div>
        </fieldset>
      )}

      <div className="actions-home">
        <button className="secondary" onClick={fullscreen}>Layar penuh</button>
        {fullStatus && <p role="status" className="status-msg">{fullStatus}</p>}
      </div>

      <p className="privacy">Kamera hanya dipakai saat pengambilan dan foto tetap di memori perangkat.</p>
      
      <button className="primary big" onClick={() => nav('capture')}>
        Mulai mengambil foto
      </button>
    </section>
  );
};
