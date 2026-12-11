// @vitest-environment jsdom
import React, { act, useReducer } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, afterEach } from 'vitest';
import { initialState, reducer } from '../domain/session';
import type { SessionState } from '../domain/types';
import { HomeScreen } from '../screens/HomeScreen';
import { CaptureScreen } from '../screens/CaptureScreen';
import { PreviewEditScreen } from '../screens/PreviewEditScreen';
import { ResultScreen } from '../screens/ResultScreen';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement | null = null;
let root: Root | null = null;

function mount(node: React.ReactElement) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(node);
  });
  return container;
}

afterEach(() => {
  if (root) {
    act(() => {
      root!.unmount();
    });
    root = null;
  }
  if (container) {
    container.remove();
    container = null;
  }
});

describe('UI screens', () => {
  it('switches mode and strip shot count cleanly on HomeScreen', () => {
    let lastNav: SessionState['screen'] | null = null;

    function Wrapper() {
      const [s, d] = useReducer(reducer, undefined, initialState);
      return (
        <HomeScreen
          s={s}
          d={d}
          nav={(screen) => {
            lastNav = screen;
          }}
          fullscreen={() => {}}
          isFullscreen={false}
          fullStatus=""
        />
      );
    }

    const el = mount(<Wrapper />);
    const radios = el.querySelectorAll<HTMLInputElement>('input[type="radio"][name="mode"]');
    expect(radios).toHaveLength(2);
    expect(radios[0].checked).toBe(true);
    expect(el.querySelectorAll('input[name="shot-count"]')).toHaveLength(0);

    act(() => {
      radios[1].click();
    });

    const countRadios = el.querySelectorAll<HTMLInputElement>('input[type="radio"][name="shot-count"]');
    expect(countRadios).toHaveLength(2);
    expect(countRadios[0].checked).toBe(true);

    act(() => {
      countRadios[1].click();
    });
    expect(countRadios[1].checked).toBe(true);

    const startBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Mulai foto'));
    expect(startBtn).toBeDefined();
    act(() => {
      startBtn!.click();
    });
    expect(lastNav).toBe('capture');
  });

  it('shows no-camera error recovery without retry button when camera is unavailable', async () => {
    function Wrapper() {
      const [s, d] = useReducer(reducer, { ...initialState(), screen: 'capture' });
      return <CaptureScreen s={s} d={d} nav={() => {}} />;
    }

    const el = mount(<Wrapper />);
    await act(async () => {
      await Promise.resolve();
    });

    const alert = el.querySelector('[role="alert"]');
    expect(alert?.textContent).toContain('Kamera tidak ditemukan di perangkat ini.');
    expect(alert?.textContent).toContain('Kembali ke Beranda');
    expect(alert?.textContent).not.toContain('Coba lagi');
  });

  it('renders PreviewEditScreen and ResultScreen required copy and ConfirmDialog', async () => {
    const slot = {
      id: 's1',
      blob: new Blob(['fake'], { type: 'image/jpeg' }),
      capturedAt: Date.now(),
      width: 640,
      height: 480,
    };
    const previewState: SessionState = {
      ...initialState(),
      screen: 'preview',
      slots: [slot],
    };

    const el = mount(<PreviewEditScreen s={previewState} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(el.textContent).toContain('Simpan foto');
    expect(el.textContent).toContain('Ambil Ulang #1');

    const thumbBtn = el.querySelector<HTMLButtonElement>('.thumb-btn');
    act(() => {
      thumbBtn!.click();
    });
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();
    expect(el.querySelector('[role="dialog"]')?.textContent).toContain('Ambil ulang foto ke-1?');

    act(() => {
      root!.unmount();
    });
    root = null;
    container!.remove();
    container = null;

    const resultState: SessionState = { ...previewState, screen: 'result', finalized: true };
    const resEl = mount(<ResultScreen s={resultState} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(resEl.textContent).toContain('Foto tersimpan lokal di perangkat ini.');
    expect(resEl.textContent).toContain('Unduh foto (PNG)');
  });

  it('allows switching editor tabs, changing border options, and adding stickers on PreviewEditScreen', async () => {
    const slot = {
      id: 's1',
      blob: new Blob(['fake'], { type: 'image/jpeg' }),
      capturedAt: Date.now(),
      width: 640,
      height: 480,
    };

    function Wrapper() {
      const [s, d] = useReducer(reducer, {
        ...initialState(),
        screen: 'preview',
        slots: [slot],
      });
      return <PreviewEditScreen s={s} d={d} nav={() => {}} />;
    }

    const el = mount(<Wrapper />);
    await act(async () => {
      await Promise.resolve();
    });

    const tabs = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    expect(tabs).toHaveLength(4);

    // Switch to Bingkai tab
    act(() => {
      tabs[1].click();
    });
    expect(el.textContent).toContain('Gaya border');
    expect(el.textContent).toContain('Warna border');

    // Switch to Stiker tab and add a sticker
    act(() => {
      tabs[2].click();
    });
    const sparkleBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.sticker-choice-btn')).find((b) =>
      b.textContent?.includes('Kilau'),
    );
    expect(sparkleBtn).toBeDefined();
    act(() => {
      sparkleBtn!.click();
    });
    expect(el.textContent).toContain('Stiker (1)');
    expect(el.textContent).toContain('Atur stiker: Kilau');
  });
});
