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
import { MirrorSwitch } from '../components/MirrorSwitch';
import { STYLES } from '../domain/styles';
import { STICKERS } from '../domain/stickers';
import { PreviewEditScreen } from '../screens/PreviewEditScreen';
import { setStyleShown, visibleStyles } from '../domain/frameVisibility';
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
    const el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} />);
    expect(el.querySelector('.kiosk-curtain')).toBeNull();
    const lamp = el.querySelector('.ready-lamp');
    expect(lamp).not.toBeNull();
    expect(lamp!.getAttribute('aria-label') ?? '').toContain('Siap');
  });

  it('home shows collage choice only for 4 shots', () => {
    let s = reducer(initialState(), { type: 'mode', mode: 'strip' });
    const hasCollage = (el: HTMLElement) => el.textContent?.includes('Kolase 2x2') ?? false;
    let el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} />);
    expect(hasCollage(el)).toBe(false);
    act(() => root!.unmount());
    root = null;
    container!.remove();
    s = reducer(s, { type: 'count', count: 4 });
    el = mount(<HomeScreen s={s} d={() => {}} nav={() => {}} />);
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

  it('Home has no LDR Together card; Photobooth LDR stays', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    const cards = Array.from(el.querySelectorAll<HTMLLabelElement>('label.mode-card')).map((c) => c.textContent ?? '');
    expect(cards.some((t) => t.includes('LDR Together'))).toBe(false);
    expect(cards.some((t) => t.includes('Photobooth LDR'))).toBe(true);
  });

  it('Home has no mirror toggle; it lives on the camera screens', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    expect(el.querySelector('.mirror-toggle')).toBeNull();
  });

  it('MirrorSwitch is one Mirror button that is pressed while mirroring and flips on click', () => {
    const picks: boolean[] = [];
    const el = mount(<MirrorSwitch on onChange={(on) => picks.push(on)} />);
    const buttons = el.querySelectorAll('button');
    expect(buttons).toHaveLength(1);
    expect(buttons[0].textContent).toBe('Mirror');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    act(() => {
      buttons[0].click();
    });
    expect(picks).toEqual([false]);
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

  it('frames the operator switched off leave the picker; a hidden default moves to the first one on', async () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const klasik = STYLES.filter((st) => st.category === 'klasik');
    const elegan = STYLES.filter((st) => st.category === 'elegan');
    setStyleShown(klasik[0].id, false);
    for (const st of elegan) setStyleShown(st.id, false);
    const dispatched: unknown[] = [];
    const s: SessionState = { ...initialState(), screen: 'preview', slots: [slot], edits: { ...initialState().edits, theme: klasik[0].id } };
    const el = mount(<PreviewEditScreen s={s} d={(a) => dispatched.push(a)} nav={() => {}} />);
    expect(dispatched).toContainEqual({ type: 'theme', value: klasik[1].id });
    const chips = Array.from(el.querySelectorAll('[aria-label="Kategori gaya"] button')).map((b) => b.textContent?.trim());
    expect(chips).not.toContain('Elegan');
    localStorage.clear();
  });

  it('LDR join choices show only for LDR, start on plain and set ldrSeam', () => {
    const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
    const group = '[aria-label="Sambungan foto berdua"]';
    const solo = mount(<PreviewEditScreen s={{ ...initialState(), screen: 'preview', slots: [slot] }} d={() => {}} nav={() => {}} />);
    expect(solo.querySelector(group)).toBeNull();
    const dispatched: unknown[] = [];
    const s: SessionState = { ...initialState(), screen: 'preview', mode: 'ldr', slots: [slot], partnerSlots: [slot] };
    const el = mount(<PreviewEditScreen s={s} d={(a) => dispatched.push(a)} nav={() => {}} />);
    const chips = Array.from(el.querySelectorAll<HTMLButtonElement>(`${group} button`));
    expect(chips.map((b) => b.textContent)).toEqual(['Sambung polos', 'Benang', 'Selotip']);
    expect(chips[0].getAttribute('aria-pressed')).toBe('true');
    act(() => chips[2].click());
    expect(dispatched).toContainEqual({ type: 'ldrSeam', value: 'tape' });
    expect(reducer(s, { type: 'ldrSeam', value: 'tape' }).edits.ldrSeam).toBe('tape');
  });

  it('the last frame left on cannot be switched off', () => {
    for (const st of STYLES.slice(1)) expect(setStyleShown(st.id, false)).toBe(true);
    expect(setStyleShown(STYLES[0].id, false)).toBe(false);
    expect(visibleStyles().map((st) => st.id)).toEqual([STYLES[0].id]);
    localStorage.clear();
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
    expect(el.querySelectorAll('.style-choice')).toHaveLength(STYLES.filter((st) => st.category === 'pola').length);
    act(() => chip('Polos').click());
    expect(el.querySelectorAll('.style-choice')).toHaveLength(STYLES.filter((st) => st.category === 'polos').length);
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
    expect(resEl.textContent).toContain('Foto tidak disimpan di perangkat ini. Unduh sebelum selesai.');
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

  it('Home shows sample results drawn with real frames', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    const showcase = el.querySelector('.frame-showcase');
    expect(showcase?.getAttribute('aria-label')).toBe('Contoh hasil: frame Boarding Pass, TKP Kangen, Diary');
    expect(showcase?.querySelectorAll('canvas')).toHaveLength(3);
  });

  it('Home side stickers are decorative only', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    const decor = el.querySelector('.home-decor');
    expect(decor?.getAttribute('aria-hidden')).toBe('true');
    expect(decor?.querySelectorAll('.decor-item').length).toBeGreaterThanOrEqual(10);
    // every sticker kind shows: illustrations, doodles and doodles on torn paper
    const ids = Array.from(decor!.querySelectorAll('img')).map((i) => decodeURIComponent(i.getAttribute('src') ?? ''));
    expect(ids.some((src) => src.includes('fill="#FBF8F1"'))).toBe(true);
    expect(ids.some((src) => src.includes('viewBox="-4 -4 112 112"'))).toBe(true);
    expect(ids.some((src) => src.includes('feDisplacementMap') && !src.includes('#FBF8F1'))).toBe(true);
  });

  it('Home feature row counts frames and stickers from the real lists', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    const items = Array.from(el.querySelectorAll('.feature-row strong')).map((n) => n.textContent);
    expect(items).toEqual([`${STYLES.length} frame`, `${STICKERS.length} stiker & coretan`, 'Caption & tanggal', 'Langsung unduh']);
  });

  it('Home has no fullscreen button', () => {
    const el = mount(<HomeScreen s={initialState()} d={() => {}} nav={() => {}} />);
    expect(el.textContent).not.toContain('Layar penuh');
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
