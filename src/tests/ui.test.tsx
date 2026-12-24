// @vitest-environment jsdom
import React, { act, useReducer } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { initialState, reducer } from '../domain/session';
import type { CustomFrame, SessionState } from '../domain/types';

// jsdom has no canvas: only the custom-frame renderer is faked, so the hole overlay can mount
vi.mock('../domain/render', async (orig) => ({
  ...(await orig<typeof import('../domain/render')>()),
  renderFramed: vi.fn(async () => ({ width: 600, height: 1200, toDataURL: () => 'data:image/png;base64,' })),
}));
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
  it('home shows ready dot without curtain', () => {
    const s = initialState();
    const el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} fullscreen={() => {}} isFullscreen={false} />);
    expect(el.querySelector('.kiosk-curtain')).toBeNull();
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
    expect(radios).toHaveLength(4);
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

  it('LDR Together card sets ldr mode with merge flag', () => {
    let latest: SessionState | null = null;
    function Wrapper() {
      const [s, d] = useReducer(reducer, undefined, initialState);
      latest = s;
      return <HomeScreen s={s} d={d} nav={() => {}} fullscreen={() => {}} isFullscreen={false} fullStatus="" />;
    }
    const el = mount(<Wrapper />);
    const cards = Array.from(el.querySelectorAll<HTMLLabelElement>('label.mode-card'));
    const together = cards.find((c) => c.textContent?.includes('LDR Together'))!;
    const ldr = cards.find((c) => c.textContent?.includes('Photobooth LDR'))!;
    act(() => {
      together.querySelector('input')!.click();
    });
    expect(latest!.mode).toBe('ldr');
    expect(latest!.ldrMerge).toBe(true);
    expect(together.className).toContain('selected');
    expect(ldr.className).not.toContain('selected');

    act(() => {
      ldr.querySelector('input')!.click();
    });
    expect(latest!.ldrMerge).toBe(false);
    expect(ldr.className).toContain('selected');
  });

  it('Home after a finished Together session keeps Together selected and routes to ldr', () => {
    const slot = { id: 't1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 1280, height: 960 };
    let s = reducer(reducer(initialState(), { type: 'mode', mode: 'ldr' }), { type: 'ldrMerge', on: true });
    s = reducer(s, { type: 'togetherComplete', merged: [slot, slot, slot] });
    let lastNav: SessionState['screen'] | null = null;
    const el = mount(
      <HomeScreen s={s} d={() => {}} nav={(x) => { lastNav = x; }} fullscreen={() => {}} isFullscreen={false} fullStatus="" />,
    );
    const cards = Array.from(el.querySelectorAll<HTMLLabelElement>('label.mode-card'));
    expect(cards.find((c) => c.textContent?.includes('LDR Together'))!.className).toContain('selected');
    expect(cards.find((c) => c.textContent?.includes('Strip foto'))!.className).not.toContain('selected');
    expect(el.querySelectorAll('input[name="shot-count"]')).toHaveLength(0);
    const start = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Mulai foto'))!;
    act(() => {
      start.click();
    });
    expect(lastNav).toBe('ldr');
  });

  it('LDR Together preview hides per-slot retake', async () => {
    const slot = { id: 't1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 1280, height: 960 };
    const s = reducer(reducer(initialState(), { type: 'ldrMerge', on: true }), {
      type: 'togetherComplete',
      merged: [slot, slot, slot],
    });
    const el = mount(<PreviewEditScreen s={{ ...s, screen: 'preview' }} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(el.querySelector('.slot-section')).toBeNull();
  });

  it('Home mirror toggle is always shown and switches mirror', () => {
    let latest: SessionState | null = null;
    function Wrapper() {
      const [s, d] = useReducer(reducer, undefined, initialState);
      latest = s;
      return <HomeScreen s={s} d={d} nav={() => {}} fullscreen={() => {}} isFullscreen={false} fullStatus="" />;
    }
    const el = mount(<Wrapper />);
    const group = el.querySelector('[aria-label="Mirror kamera"]')!;
    expect(group).not.toBeNull();
    const [on, off] = Array.from(group.querySelectorAll('button'));
    expect(on.getAttribute('aria-pressed')).toBe('true');
    act(() => {
      off.click();
    });
    expect(latest!.mirror).toBe(false);
    expect(off.getAttribute('aria-pressed')).toBe('true');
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
    expect(tray).not.toBeNull();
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

  it('result shows preview stage without printer slot', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const s: SessionState = { ...initialState(), screen: 'result', slots: [slot] };
    const el = mount(<ResultScreen s={s} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    const stage = el.querySelector('.result-stage');
    expect(stage).not.toBeNull();
    expect(stage?.querySelector('.printer-slot')).toBeNull();
  });

  it('editor has 4 tabs, gaya shows 6 styles and no border controls', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const s: SessionState = { ...initialState(), screen: 'preview', slots: [slot] };
    const el = mount(<PreviewEditScreen s={s} d={() => {}} nav={() => {}} />);
    await act(async () => {
      await Promise.resolve();
    });
    const tabs = Array.from(el.querySelectorAll('[role="tab"]')).map((t) => t.textContent?.trim());
    expect(tabs).toEqual(['Gaya', 'Coret', 'Stiker', 'Teks']);
    const panel = el.querySelector('[role="tabpanel"]')!;
    const chips = Array.from(panel.querySelectorAll('[aria-label="Kategori gaya"] button')).map((b) => b.textContent?.trim());
    expect(chips).toEqual(['Klasik', 'Polos', 'Pola', 'Casual', 'Manis', 'Elegan', 'Vintage', 'Musiman']);
    expect(panel.querySelectorAll('.style-choice')).toHaveLength(6);
    expect(el.textContent).not.toContain('Ketebalan border');
    expect(el.textContent).not.toContain('Motif latar');
  });

  it('Reset edit moves the category chip back to the default style', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    function Wrapper() {
      const [s, d] = useReducer(reducer, {
        ...initialState(),
        screen: 'preview' as const,
        slots: [slot],
        edits: { ...initialState().edits, theme: 'gingham-pink' },
      });
      return <PreviewEditScreen s={s} d={d} nav={() => {}} />;
    }
    const el = mount(<Wrapper />);
    const pressed = () => el.querySelector('[aria-label="Kategori gaya"] button[aria-pressed="true"]')?.textContent?.trim();
    expect(pressed()).toBe('Pola');
    act(() => Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('Reset edit'))!.click());
    expect(pressed()).toBe('Klasik');
  });

  it('gaya categories switch the style grid; own color sets a solid theme', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const dispatched: unknown[] = [];
    const s: SessionState = { ...initialState(), screen: 'preview', slots: [slot], edits: { ...initialState().edits, theme: 'gingham-pink' } };
    const el = mount(<PreviewEditScreen s={s} d={(a) => dispatched.push(a)} nav={() => {}} />);
    const chip = (label: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('[aria-label="Kategori gaya"] button')).find((b) => b.textContent?.trim() === label)!;
    // opens on the category of the current style
    expect(chip('Pola').getAttribute('aria-pressed')).toBe('true');
    expect(el.querySelectorAll('.style-choice')).toHaveLength(14);
    act(() => chip('Polos').click());
    expect(el.querySelectorAll('.style-choice')).toHaveLength(10);
    const color = el.querySelector<HTMLInputElement>('input[type="color"][aria-label="Warna sendiri"]')!;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
    act(() => {
      setter.call(color, '#123456');
      color.dispatchEvent(new Event('input', { bubbles: true }));
    });
    expect(dispatched).toContainEqual({ type: 'theme', value: 'solid:#123456' });
  });

  it('arrow right moves from Gaya to Coret tab, which has a board and a disabled make-sticker button', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const s: SessionState = { ...initialState(), screen: 'preview', slots: [slot] };
    const el = mount(<PreviewEditScreen s={s} d={() => {}} nav={() => {}} />);
    const tablist = el.querySelector('[role="tablist"]')!;
    act(() => {
      tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    const selected = el.querySelector('[role="tab"][aria-selected="true"]');
    expect(selected?.textContent?.trim()).toBe('Coret');
    expect(el.querySelector('.draw-board svg')).not.toBeNull();
    const make = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('Jadikan stiker'));
    expect(make?.disabled).toBe(true);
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

  it('adds a sticker, writes a caption and picks a caption style on PreviewEditScreen', async () => {
    const slot = { id: 's1', blob: new Blob(['fake'], { type: 'image/jpeg' }), capturedAt: Date.now(), width: 640, height: 480 };
    function Wrapper() {
      const [s, d] = useReducer(reducer, { ...initialState(), screen: 'preview', slots: [slot] });
      return <PreviewEditScreen s={s} d={d} nav={() => {}} />;
    }
    const el = mount(<Wrapper />);
    await act(async () => {
      await Promise.resolve();
    });
    const tabs = el.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    act(() => tabs[2].click());
    const kilau = el.querySelector<HTMLButtonElement>('[aria-label="Tambah stiker Kilau"]');
    expect(kilau).not.toBeNull();
    act(() => kilau!.click());
    expect(el.textContent).toContain('Hapus stiker');
    const colorBtns = Array.from(el.querySelectorAll<HTMLButtonElement>('.sticker-color-btn'));
    expect(colorBtns.map((b) => b.textContent?.trim())).toEqual(['Hitam', 'Putih', 'Lime']);
    expect(colorBtns[2].getAttribute('aria-pressed')).toBe('true');
    act(() => colorBtns[1].click());
    expect(el.querySelector('.sticker-color-btn[aria-pressed="true"]')?.textContent?.trim()).toBe('Putih');

    const tablist = el.querySelector<HTMLDivElement>('[role="tablist"]')!;
    act(() => {
      tablist.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    });
    expect(el.querySelector('#tab-text')?.getAttribute('aria-selected')).toBe('true');

    const chip = Array.from(el.querySelectorAll<HTMLButtonElement>('.caption-chip')).find((b) => b.textContent === 'Best day ever')!;
    await act(async () => chip.click());
    expect(el.querySelector<HTMLInputElement>('#edit-text')?.value).toBe('Best day ever');

    const hand = Array.from(el.querySelectorAll<HTMLButtonElement>('button[aria-pressed]')).find((b) => b.textContent?.includes('Tulisan tangan'))!;
    act(() => hand.click());
    expect(hand.getAttribute('aria-pressed')).toBe('true');
  });
  it('drawing on the Coret board and making a sticker places it on the photo', async () => {
    const slot = { id: 's1', blob: new Blob(['fake'], { type: 'image/jpeg' }), capturedAt: Date.now(), width: 640, height: 480 };
    function Wrapper() {
      const [s, d] = useReducer(reducer, { ...initialState(), screen: 'preview', slots: [slot] });
      return <PreviewEditScreen s={s} d={d} nav={() => {}} />;
    }
    // StrictMode like main.tsx: it re-runs state updaters during render, after the event is gone
    const el = mount(
      <React.StrictMode>
        <Wrapper />
      </React.StrictMode>,
    );
    await act(async () => {
      await Promise.resolve();
    });
    act(() => el.querySelectorAll<HTMLButtonElement>('[role="tab"]')[1].click());
    const board = el.querySelector<HTMLDivElement>('.draw-board')!;
    const fire = (type: string, x: number, y: number) =>
      act(() => {
        board.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y }));
      });
    fire('pointerdown', 10, 10);
    fire('pointermove', 40, 30);
    fire('pointerup', 40, 30);
    expect(board.querySelector('path')?.getAttribute('d')).toBe('M10 10 L40 30');
    const make = Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) => b.textContent?.includes('Jadikan stiker'))!;
    expect(make.disabled).toBe(false);
    act(() => make.click());
    expect(el.querySelector('.sticker-tip')?.textContent).toContain('1 terpasang');
    expect(board.querySelector('path')).toBeNull();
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

  describe('custom frame', () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const frame: CustomFrame = {
      id: 'f1',
      name: 'Pesta',
      blob: new Blob(['p'], { type: 'image/png' }),
      width: 600,
      height: 1200,
      holes: [
        { x: 50, y: 50, w: 500, h: 400 },
        { x: 50, y: 600, w: 500, h: 400 },
      ],
      createdAt: 1,
    };
    const framedState = (): SessionState => {
      let s = reducer(reducer(initialState(), { type: 'mode', mode: 'strip' }), { type: 'count', count: 2 });
      s = reducer(s, { type: 'photo', slot: 0, photo: slot });
      s = reducer(s, { type: 'photo', slot: 1, photo: { ...slot, id: 's2' } });
      return { ...reducer(s, { type: 'frame', frame }), screen: 'preview' };
    };
    const settle = () =>
      act(async () => {
        await new Promise((r) => setTimeout(r, 0));
      });

    it('shows one adjust target per hole', async () => {
      const el = mount(<PreviewEditScreen s={framedState()} d={() => {}} nav={() => {}} />);
      await settle();
      expect(el.querySelector('[aria-label="Atur foto 1"]')).not.toBeNull();
      expect(el.querySelector('[aria-label="Atur foto 2"]')).not.toBeNull();
    });

    it('selecting a hole shows the zoom slider, which dispatches framePos for that hole', async () => {
      const d = vi.fn();
      const el = mount(<PreviewEditScreen s={framedState()} d={d} nav={() => {}} />);
      await settle();
      act(() => el.querySelector<HTMLButtonElement>('[aria-label="Atur foto 2"]')!.click());
      const zoom = el.querySelector<HTMLInputElement>('input[aria-label="Zoom foto"]')!;
      expect(zoom).not.toBeNull();
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      act(() => {
        setter.call(zoom, '2');
        zoom.dispatchEvent(new Event('input', { bubbles: true }));
      });
      expect(d).toHaveBeenCalledWith(expect.objectContaining({ type: 'framePos', index: 1 }));
      const action = d.mock.calls.find(([a]) => a.type === 'framePos')![0];
      expect(action.pos.zoom).toBe(2);
    });

    it('Teks tab shows a note instead of caption controls', async () => {
      const el = mount(<PreviewEditScreen s={framedState()} d={() => {}} nav={() => {}} />);
      await settle();
      const teks = Array.from(el.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find((t) => t.textContent === 'Teks')!;
      act(() => teks.click());
      expect(el.textContent).toContain('Teks tidak tersedia untuk bingkai kustom.');
      expect(el.querySelector('#edit-text')).toBeNull();
    });
  });
});
