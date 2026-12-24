import React, { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { initialState, newId, reducer, validRoute, type Action } from './domain/session';
import { isSyncedAction, normalizeRoomCode, withStickerUid } from './domain/ldr';
import { ldrLink } from './domain/ldrLink';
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

const STEPS: { id: SessionState['screen']; label: string }[] = [
  { id: 'home', label: 'Beranda' },
  { id: 'capture', label: 'Ambil' },
  { id: 'preview', label: 'Edit' },
  { id: 'result', label: 'Hasil' },
];

function App() {
  const [state, localDispatch] = useReducer(reducer, undefined, initialState);
  const stateRef = useRef(state);
  stateRef.current = state;
  const [pairNotice, setPairNotice] = useState('');

  const pairActive = () => stateRef.current.mode === 'ldr' && ldrLink.open; // reads refs only

  // LDR pair: shared edits go to the partner too, so both editors show the same photo
  // stable identity: screens list dispatch and nav in effect deps, and a new one would rerun them
  const dispatch = useCallback((a: Action) => {
    const action = withStickerUid(a, () => newId('stk'));
    localDispatch(action);
    if (pairActive() && isSyncedAction(action)) ldrLink.send({ type: 'edit', action });
  }, []);

  const go = useCallback((screen: SessionState['screen'], routeState: SessionState = stateRef.current) => {
    const target = validRoute(screen, routeState, screen === 'capture' || screen === 'ldr') ? screen : 'home';
    const path = target === 'home' ? '/' : `/${target}`;
    if (location.pathname !== path) {
      history.pushState({}, '', path);
    }
    localDispatch({ type: 'navigate', screen: target });
  }, []);

  // LDR pair: editor and result are visited together; leaving for Beranda ends the pair
  const nav = useCallback((screen: SessionState['screen'], routeState: SessionState = stateRef.current) => {
    if (pairActive()) {
      if (screen === 'preview' || screen === 'result') ldrLink.send({ type: 'goto', screen, edits: routeState.edits, sessionId: routeState.sessionId });
      else if (screen === 'home') ldrLink.close();
    }
    go(screen, routeState);
  }, [go]);

  useEffect(() => {
    const off = ldrLink.on((msg) => {
      if (stateRef.current.mode !== 'ldr') return;
      if (msg.type === 'edit') {
        localDispatch(msg.action);
      } else if (msg.type === 'goto') {
        let next = stateRef.current;
        const steps: Action[] = [
          ...(msg.edits ? [{ type: 'syncEdits' as const, edits: msg.edits, sessionId: msg.sessionId }] : []),
          ...(msg.screen === 'result' ? [{ type: 'finalize' as const }] : []),
        ];
        steps.forEach((a) => {
          next = reducer(next, a);
          localDispatch(a);
        });
        go(msg.screen, next);
      } else if (msg.type === 'bye') {
        setPairNotice('Pasangan sudah keluar. Kamu tetap bisa lanjut sendiri.');
      }
    });
    const offClose = ldrLink.onClose(() => {
      const sc = stateRef.current.screen;
      if (sc === 'preview' || sc === 'result') setPairNotice((n) => n || 'Koneksi dengan pasangan terputus. Kamu tetap bisa lanjut sendiri.');
    });
    return () => {
      off();
      offClose();
    };
  }, []);

  // back on Beranda (button, browser back or idle reset): the pair session is over
  useEffect(() => {
    if (state.screen === 'home') {
      if (ldrLink.open) ldrLink.close();
      setPairNotice('');
    }
  }, [state.screen]);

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

  const steps: { id: SessionState['screen']; label: string }[] = [
    STEPS[0],
    state.mode === 'ldr' ? { id: 'ldr', label: 'Room LDR' } : STEPS[1],
    STEPS[2],
    STEPS[3],
  ];
  const currentIdx = steps.findIndex((step) => step.id === state.screen);

  const renderScreen = () => {
    const props = { s: state, d: dispatch, nav };
    switch (state.screen) {
      case 'home':
        return <HomeScreen {...props} />;
      case 'capture':
        return <CaptureScreen {...props} />;
      case 'ldr':
        return <LdrScreen {...props} />;
      case 'preview':
        return <PreviewEditScreen {...props} />;
      case 'result':
        return <ResultScreen {...props} />;
      case 'gallery':
        return <GalleryScreen onClose={() => nav('home')} />;
      default:
        return <HomeScreen {...props} />;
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
      {pairNotice && (
        <div className="global-error pair-notice" role="status">
          <p>{pairNotice}</p>
          <button type="button" onClick={() => setPairNotice('')}>
            Tutup
          </button>
        </div>
      )}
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
