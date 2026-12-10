import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, reducer, validRoute } from './domain/session';
import type { SessionState } from './domain/types';

import { HomeScreen } from './screens/HomeScreen';
import { CaptureScreen } from './screens/CaptureScreen';
import { PreviewEditScreen } from './screens/PreviewEditScreen';
import { ResultScreen } from './screens/ResultScreen';
import { CameraIcon, CheckIcon } from './components/Icons';

import './styles/app.css';

const STEPS: { id: SessionState['screen']; label: string }[] = [
  { id: 'home', label: 'Beranda' },
  { id: 'capture', label: 'Ambil' },
  { id: 'preview', label: 'Edit' },
  { id: 'result', label: 'Hasil' },
];

function App() {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  const [fullStatus, setFullStatus] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  const nav = (screen: SessionState['screen'], routeState: SessionState = stateRef.current) => {
    const target = validRoute(screen, routeState, screen === 'capture') ? screen : 'home';
    const path = target === 'home' ? '/' : `/${target}`;
    if (location.pathname !== path) {
      history.pushState({}, '', path);
    }
    dispatch({ type: 'navigate', screen: target });
  };

  useEffect(() => {
    const syncRoute = (isInitial: boolean) => {
      const rawPath = location.pathname.replace(/^\/+|\/+$/g, '') as SessionState['screen'] | '';
      const candidate: SessionState['screen'] =
        rawPath === 'capture' || rawPath === 'preview' || rawPath === 'result' ? rawPath : 'home';
      const allowCapture = !isInitial && stateRef.current.screen !== 'home';
      const target = validRoute(candidate, stateRef.current, allowCapture) ? candidate : 'home';
      const targetPath = target === 'home' ? '/' : `/${target}`;
      if (location.pathname !== targetPath) {
        history.replaceState({}, '', targetPath);
      }
      dispatch({ type: 'navigate', screen: target });
    };

    syncRoute(true);
    const onPopState = () => syncRoute(false);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const active = Boolean(document.fullscreenElement);
      setIsFullscreen(active);
      setFullStatus(active ? 'Layar penuh aktif.' : '');
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        setFullStatus('Layar penuh aktif.');
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
        setFullStatus('Keluar layar penuh.');
      }
    } catch {
      setFullStatus('Layar penuh tidak tersedia. Aplikasi tetap dapat digunakan.');
    }
  };

  const currentIdx = STEPS.findIndex((step) => step.id === state.screen);

  const renderScreen = () => {
    const props = { s: state, d: dispatch, nav };
    switch (state.screen) {
      case 'home':
        return (
          <HomeScreen
            {...props}
            fullscreen={toggleFullscreen}
            isFullscreen={isFullscreen}
            fullStatus={fullStatus}
          />
        );
      case 'capture':
        return <CaptureScreen {...props} />;
      case 'preview':
        return <PreviewEditScreen {...props} />;
      case 'result':
        return <ResultScreen {...props} />;
      default:
        return (
          <HomeScreen
            {...props}
            fullscreen={toggleFullscreen}
            isFullscreen={isFullscreen}
            fullStatus={fullStatus}
          />
        );
    }
  };

  return (
    <div className="shell">
      <header className="top-header">
        <div className="header-content">
          <strong className="brand">
            <span className="brand-icon" aria-hidden="true">
              <CameraIcon size={20} />
            </span>
            <span>Photobooth</span>
          </strong>
          <nav className="steps-nav" aria-label="Langkah-langkah">
            {STEPS.map((step, idx) => {
              const isCurrent = state.screen === step.id;
              const isDone = idx < currentIdx;
              return (
                <span
                  key={step.id}
                  className={`step ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className="step-num" aria-hidden="true">
                    {isDone ? <CheckIcon size={12} /> : idx + 1}
                  </span>
                  <span className="step-label">{step.label}</span>
                </span>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="container">{renderScreen()}</main>
      {state.error && state.screen !== 'capture' && (
        <div className="global-error" role="alert">
          <p>{state.error}</p>
          <button type="button" onClick={() => dispatch({ type: 'error', value: null })}>
            Tutup
          </button>
        </div>
      )}
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}
