// @vitest-environment jsdom
import React, { act, useReducer } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, afterEach } from 'vitest';
import { initialState, reducer } from '../domain/session';
import type { SessionState } from '../domain/types';
import { HomeScreen } from '../screens/HomeScreen';
import { CaptureScreen } from '../screens/CaptureScreen';
import { LdrScreen } from '../screens/LdrScreen';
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
  it('home shows curtain and ready lamp', () => {
    const s = initialState();
    const el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} fullscreen={() => {}} isFullscreen={false} />);
    const curtain = el.querySelector('.kiosk-curtain');
    expect(curtain).not.toBeNull();
    expect(curtain!.getAttribute('aria-hidden')).toBe('true');
    const lamp = el.querySelector('.ready-lamp');
    expect(lamp).not.toBeNull();
    expect(lamp!.getAttribute('aria-label') ?? '').toContain('Siap');
  });

  it('home shows collage choice only for 4 shots', () => {
    let s = reducer(initialState(), { type: 'mode', mode: 'strip' });
    const hasCollage = (el: HTMLElement) => el.textContent?.includes('Kolase 2x2') ?? false;
    let el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} fullscreen={() => {}} isFullscreen={false} />);
    expect(hasCollage(el)).toBe(false);
    act(() => root!.unmount());
    root = null;
    container!.remove();
    s = reducer(s, { type: 'count', count: 4 });
    el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} fullscreen={() => {}} isFullscreen={false} />);
    expect(hasCollage(el)).toBe(true);
    expect(el.querySelectorAll('input[name="layout"]')).toHaveLength(2);
  });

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
    expect(radios).toHaveLength(3);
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

    act(() => {
      radios[2].click();
    });
    const ldrBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Mulai foto LDR'));
    expect(ldrBtn).toBeDefined();
    act(() => {
      ldrBtn!.click();
    });
    expect(lastNav).toBe('ldr');
  });

  it('capture strip frames are numbered', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    let s = reducer(initialState(), { type: 'mode', mode: 'strip' });
    s = reducer(s, { type: 'photo', slot: 0, photo: slot });
    s = { ...s, screen: 'capture' };
    const el = mount(<CaptureScreen s={s} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    const tray = el.querySelector('.live-strip-tray');
    expect(tray?.classList.contains('film-strip')).toBe(true);
    const labels = Array.from(el.querySelectorAll('.frame-no')).map((n) => n.textContent);
    expect(labels).toEqual(['#01', '#02', '#03']);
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

  it('result slides out of printer slot', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const s: SessionState = { ...initialState(), screen: 'result', slots: [slot] };
    const el = mount(<ResultScreen s={s} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    const stage = el.querySelector('.result-stage');
    expect(stage?.querySelector('.printer-slot')).not.toBeNull();
    expect(stage?.querySelector('.printer-output')).not.toBeNull();
  });

  it('single preview sits in a polaroid', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const single: SessionState = { ...initialState(), screen: 'preview', slots: [slot] };
    const el = mount(<PreviewEditScreen s={single} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(el.querySelector('.preview-stage')?.classList.contains('polaroid')).toBe(true);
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

    // Keyboard ArrowRight switches from Stiker tab to Teks tab
    const tablist = el.querySelector<HTMLDivElement>('[role="tablist"]')!;
    act(() => {
      tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(el.querySelector('#tab-text')?.getAttribute('aria-selected')).toBe('true');

    // Quick caption chip updates text input and fontStyle toggles work
    const captionChip = Array.from(el.querySelectorAll<HTMLButtonElement>('.caption-chip')).find((b) =>
      b.textContent?.includes('Best Day Ever'),
    );
    expect(captionChip).toBeDefined();
    await act(async () => {
      captionChip!.click();
      await Promise.resolve();
    });
    expect(el.querySelector<HTMLInputElement>('#edit-text')?.value).toContain('Best Day Ever');

    // Switch back to Bingkai tab and choose a frame overlay
    act(() => {
      tabs[1].click();
    });
    const filmOverlayBtn = Array.from(el.querySelectorAll<HTMLButtonElement>('.overlay-card-btn')).find((b) =>
      b.textContent?.includes('Rol Film 35mm'),
    );
    expect(filmOverlayBtn).toBeDefined();
    await act(async () => {
      filmOverlayBtn!.click();
      await Promise.resolve();
    });
    expect(filmOverlayBtn!.getAttribute('aria-pressed')).toBe('true');
    expect(el.textContent).toContain('Overlay: Rol Film 35mm');
  });

  it('shows inline dismissible fullscreen fallback notice on HomeScreen', async () => {
    let dismissed = false;
    const el = mount(
      <HomeScreen
        s={initialState()}
        d={() => {}}
        nav={() => {}}
        fullscreen={() => {}}
        isFullscreen={false}
        fullNotice={{
          kind: 'error',
          message: 'Layar penuh tidak tersedia. Aplikasi tetap dapat digunakan.',
        }}
        clearFullNotice={() => {
          dismissed = true;
        }}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    expect(el.textContent).toContain('Layar penuh tidak tersedia. Aplikasi tetap dapat digunakan.');
    const closeBtn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent === 'Tutup');
    expect(closeBtn).toBeDefined();
    act(() => {
      closeBtn!.click();
    });
    expect(dismissed).toBe(true);
  });

  it('validates room code on LdrScreen lobby and hides slot retake in LDR preview mode', async () => {
    function LdrWrapper() {
      const [s, d] = useReducer(reducer, { ...initialState(), mode: 'ldr', screen: 'ldr' });
      return <LdrScreen s={s} d={d} nav={() => {}} />;
    }

    const el = mount(<LdrWrapper />);
    const input = el.querySelector<HTMLInputElement>('input.ldr-code-input')!;
    expect(input).toBeDefined();

    const joinForm = el.querySelector<HTMLFormElement>('form.ldr-lobby-box')!;
    act(() => {
      joinForm.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    expect(el.querySelector('[role="alert"]')?.textContent).toContain('Kode harus 6 karakter.');

    act(() => {
      root!.unmount();
    });
    root = null;
    container!.remove();
    container = null;

    const slot = {
      id: 'ldr1',
      blob: new Blob(['fake'], { type: 'image/jpeg' }),
      capturedAt: Date.now(),
      width: 640,
      height: 480,
    };
    const ldrPreviewState: SessionState = {
      ...initialState(),
      mode: 'ldr',
      shotCount: 2,
      screen: 'preview',
      slots: [slot, slot],
      partnerSlots: [slot, slot],
    };

    const previewEl = mount(<PreviewEditScreen s={ldrPreviewState} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(previewEl.querySelector('.slot-section')).toBeNull();
    expect(previewEl.textContent).toContain('Simpan foto');
  });
});
