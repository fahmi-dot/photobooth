// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { initialState } from '../domain/session';
import type { SessionState } from '../domain/types';
import { ResultScreen } from '../screens/ResultScreen';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;
const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
const state: SessionState = { ...initialState(), screen: 'result', slots: [slot], finalized: true };
const d = vi.fn();
const nav = vi.fn();

function mount() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => root!.render(<ResultScreen s={state} d={d} nav={nav} />));
  return container;
}
const advance = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const resetHappened = () => d.mock.calls.some((c) => c[0].type === 'restart') && nav.mock.calls.some((c) => c[0] === 'home');

beforeEach(() => {
  vi.useFakeTimers();
  d.mockClear();
  nav.mockClear();
});
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  vi.useRealTimers();
});

describe('result auto-reset', () => {
  it('result resets after 60s idle', () => {
    mount();
    advance(59000);
    expect(resetHappened()).toBe(false);
    advance(1000);
    expect(resetHappened()).toBe(true);
  });

  it('warning shows in last 10s and Tetap di sini cancels', () => {
    const el = mount();
    advance(50000);
    expect(el.textContent).toContain('Kembali ke beranda dalam 10');
    const stay = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Tetap di sini'))!;
    act(() => stay.click());
    expect(el.textContent).not.toContain('Kembali ke beranda dalam');
    advance(59000);
    expect(resetHappened()).toBe(false);
  });

  it('input restarts timer', () => {
    mount();
    advance(55000);
    act(() => {
      document.dispatchEvent(new Event('pointerdown'));
    });
    advance(55000);
    expect(resetHappened()).toBe(false);
  });

  it('paused while confirm dialog open', () => {
    const el = mount();
    const restart = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Mulai baru'))!;
    act(() => restart.click());
    advance(70000);
    expect(resetHappened()).toBe(false);
  });
});
