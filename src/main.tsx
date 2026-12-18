import React, { useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, reducer, validRoute } from './domain/session';
import { normalizeRoomCode } from './domain/ldr';
import type { SessionState } from './domain/types';

import { HomeScreen } from './screens/HomeScreen';
import { CaptureScreen } from './screens/CaptureScreen';
import { LdrScreen } from './screens/LdrScreen';
import { PreviewEditScreen } from './screens/PreviewEditScreen';
import { ResultScreen } from './screens/ResultScreen';
import { GalleryScreen } from './screens/GalleryScreen';
import { OperatorAccess } from './components/OperatorAccess';
import { CheckIcon } from './components/Icons';

import './styles/app.css';

export type FullscreenNotice = {
  kind: 'info' | 'error';
  message: string;
} | null;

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

  const [fullNotice, setFullNotice] = useState<FullscreenNotice>(null);
  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false,
  );

  const nav = (screen: SessionState['screen'], routeState: SessionState = stateRef.current) => {
    const target = validRoute(screen, routeState, screen === 'capture' || screen === 'ldr') ? screen : 'home';
    const path = target === 'home' ? '/' : `/${target}`;
    if (location.pathname !== path) {
      history.pushState({}, '', path);
    }
    dispatch({ type: 'navigate', screen: target });
  };

  useEffect(() => {
    const syncRoute = (isInitial: boolean) => {
      if (isInitial) {
        const roomParam = new URLSearchParams(location.search).get('room');
        const cleanRoom = roomParam ? normalizeRoomCode(roomParam) : '';
        if (cleanRoom) {
          dispatch({ type: 'mode', mode: 'ldr' });
          dispatch({ type: 'roomCode', value: cleanRoom });
          const nextUrl = `/ldr?room=${cleanRoom}`;
          if (location.pathname + location.search !== nextUrl) {
            history.replaceState({}, '', nextUrl);
          }
          dispatch({ type: 'navigate', screen: 'ldr' });
          return;
        }
      }

      const rawPath = location.pathname.replace(/^\/+|\/+$/g, '') as SessionState['screen'] | '';
      const candidate: SessionState['screen'] =
        rawPath === 'capture' || rawPath === 'ldr' || rawPath === 'preview' || rawPath === 'result'
          ? rawPath
          : 'home';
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
      setFullNotice(active ? { kind: 'info', message: 'Layar penuh aktif.' } : null);
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (!document.documentElement.requestFullscreen) {
          throw new Error('unsupported');
        }
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
        setFullNotice({ kind: 'info', message: 'Layar penuh aktif.' });
      } else {
        await document.exitFullscreen();
        setIsFullscreen(false);
        setFullNotice({ kind: 'info', message: 'Keluar layar penuh.' });
      }
    } catch {
      setFullNotice({
        kind: 'error',
        message: 'Layar penuh tidak tersedia. Aplikasi tetap dapat digunakan.',
      });
    }
  };

  const steps: { id: SessionState['screen']; label: string }[] = [
    STEPS[0],
    state.mode === 'ldr' || state.ldrMerge ? { id: 'ldr', label: 'Room LDR' } : STEPS[1],
    STEPS[2],
    STEPS[3],
  ];
  const currentIdx = steps.findIndex((step) => step.id === state.screen);

  const renderScreen = () => {
    const props = { s: state, d: dispatch, nav };
    const fullscreenProps = {
      fullscreen: toggleFullscreen,
      isFullscreen,
      fullNotice,
      clearFullNotice: () => setFullNotice(null),
    };
    switch (state.screen) {
      case 'home':
        return <HomeScreen {...props} {...fullscreenProps} />;
      case 'capture':
        return <CaptureScreen {...props} />;
      case 'ldr':
        return <LdrScreen {...props} />;
      case 'preview':
        return <PreviewEditScreen {...props} />;
      case 'result':
        return <ResultScreen {...props} {...fullscreenProps} />;
      case 'gallery':
        return <GalleryScreen onClose={() => nav('home')} />;
      default:
        return <HomeScreen {...props} {...fullscreenProps} />;
    }
  };

  return (
    <div className="shell">
      <header className="top-header">
        <div className="header-content">
          {/* Gallery is opened by in-app dispatch only, never via URL/history. */}
          <OperatorAccess onUnlock={() => dispatch({ type: 'navigate', screen: 'gallery' })}>
            <strong className="brand">
              <span className="brand-icon" aria-hidden="true">
                <img src="/logo/logo-dark.png" alt="" />
              </span>
              <span>OUR.SHOOTS</span>
            </strong>
          </OperatorAccess>
          <nav className="steps-nav" aria-label="Langkah-langkah">
            {steps.map((step, idx) => {
              const isCurrent = state.screen === step.id;
              const isDone = idx < currentIdx;
              const isUnavailable = idx > currentIdx && !validRoute(step.id, state, false);
              const srState = isCurrent
                ? ' (langkah saat ini)'
                : isDone
                  ? ' (selesai)'
                  : isUnavailable
                    ? ' (belum tersedia)'
                    : '';
              return (
                <span
                  key={step.id}
                  className={`step ${isCurrent ? 'active' : ''} ${isDone ? 'done' : ''} ${isUnavailable ? 'unavailable' : ''}`}
                  aria-current={isCurrent ? 'step' : undefined}
                >
                  <span className="step-num" aria-hidden="true">
                    {isDone ? <CheckIcon size={12} /> : idx + 1}
                  </span>
                  <span className="step-label">
                    {step.label}
                    {srState && <span className="sr-only">{srState}</span>}
                  </span>
                </span>
              );
            })}
          </nav>
        </div>
      </header>
      <main className="container">{renderScreen()}</main>
      {state.error && state.screen !== 'capture' && state.screen !== 'ldr' && (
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
