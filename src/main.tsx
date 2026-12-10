import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, reducer, validRoute } from './domain/session';
import type { SessionState } from './domain/types';

import { HomeScreen } from './screens/HomeScreen';
import { CaptureScreen } from './screens/CaptureScreen';
import { PreviewEditScreen } from './screens/PreviewEditScreen';
import { ResultScreen } from './screens/ResultScreen';

import './styles/app.css';

const STEPS = [
  { id: 'home', label: 'Beranda' },
  { id: 'capture', label: 'Ambil' },
  { id: 'preview', label: 'Edit' },
  { id: 'result', label: 'Hasil' }
];

function App() {
  const [state, dispatch] = useState<SessionState>(initialState());
  const [fullStatus, setFullStatus] = useState('');

  const nav = (screen: SessionState['screen'], routeState: SessionState = state) => {
    if (!validRoute(screen, routeState)) {
      screen = 'home';
    }
    history.pushState({}, '', screen === 'home' ? '/' : `/${screen}`);
    dispatch(s => reducer(s, { type: 'navigate', screen }));
  };

  useEffect(() => {
    const handlePopState = () => {
      const path = location.pathname.slice(1) as SessionState['screen'] || 'home';
      dispatch(s => {
        const target = validRoute(path, s) ? path : 'home';
        return reducer(s, { type: 'navigate', screen: target });
      });
    };
    handlePopState();
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setFullStatus('Layar penuh aktif.');
      } else {
        await document.exitFullscreen();
        setFullStatus('Keluar layar penuh.');
      }
    } catch {
      setFullStatus('Layar penuh tidak didukung browser ini.');
    }
  };

  const renderScreen = () => {
    const props = { s: state, d: dispatch, nav };
    switch (state.screen) {
      case 'home': return <HomeScreen {...props} fullscreen={toggleFullscreen} fullStatus={fullStatus} />;
      case 'capture': return <CaptureScreen {...props} />;
      case 'preview': return <PreviewEditScreen {...props} />;
      case 'result': return <ResultScreen {...props} />;
      default: return <HomeScreen {...props} fullscreen={toggleFullscreen} fullStatus={fullStatus} />;
    }
  };

  return (
    <div className="shell">
      <header className="top-header">
        <div className="header-content">
          <strong className="brand">Photobooth</strong>
          <nav className="steps-nav" aria-label="Langkah-langkah">
            {STEPS.map((step, idx) => (
              <span key={step.id} className={`step ${state.screen === step.id ? 'active' : ''}`} aria-current={state.screen === step.id ? 'step' : undefined}>
                <span className="step-num">{idx + 1}</span>
                <span className="step-label">{step.label}</span>
              </span>
            ))}
          </nav>
        </div>
      </header>
      <main className="container">{renderScreen()}</main>
      {state.error && (
        <div className="global-error" role="alert">
          <p>{state.error}</p>
          <button onClick={() => dispatch(s => reducer(s, { type: 'error', value: null }))}>Tutup</button>
        </div>
      )}
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(<React.StrictMode><App /></React.StrictMode>);
}
