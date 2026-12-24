// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { hiddenStyles } from '../domain/frameVisibility';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';

vi.mock('../domain/gallery', async (orig) => ({
  ...(await orig<typeof import('../domain/gallery')>()),
  listResults: vi.fn(async () => [
    { id: 'new', createdAt: 2000, mode: 'single', blob: new Blob(['b']) },
    { id: 'old', createdAt: 1000, mode: 'strip', blob: new Blob(['a']) },
  ]),
  deleteResult: vi.fn(async () => {}),
  clearResults: vi.fn(async () => {}),
  listFrames: vi.fn(async () => [
    {
      id: 'f1',
      name: 'Pesta',
      blob: new Blob(['p']),
      width: 600,
      height: 1800,
      holes: [
        { x: 0, y: 0, w: 100, h: 100 },
        { x: 0, y: 200, w: 100, h: 100 },
        { x: 0, y: 400, w: 100, h: 100 },
      ],
      createdAt: 1,
    },
  ]),
  deleteFrame: vi.fn(async () => {}),
}));

import { PinDialog } from '../components/PinDialog';
import { OperatorAccess } from '../components/OperatorAccess';
import { GalleryScreen } from '../screens/GalleryScreen';
import { deleteFrame, deleteResult, setPin } from '../domain/gallery';
import { initialState, validRoute } from '../domain/session';
import { CATEGORIES, STYLES } from '../domain/styles';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

async function mount(node: React.ReactElement) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => root!.render(node));
  return container;
}

function type(input: HTMLInputElement, value: string) {
  const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
  act(() => {
    setter.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
}

async function submit(el: HTMLElement) {
  await act(async () => {
    el.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
}

beforeEach(() => {
  localStorage.clear();
  URL.createObjectURL = vi.fn(() => 'blob:x');
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe('PinDialog', () => {
  it('pin dialog set mode rejects mismatch', async () => {
    const onSuccess = vi.fn();
    const el = await mount(<PinDialog mode="set" onSuccess={onSuccess} onCancel={() => {}} />);
    const [pin, confirm] = Array.from(el.querySelectorAll('input'));
    type(pin, '1234');
    type(confirm, '1235');
    await submit(el);
    expect(el.textContent).toContain('PIN tidak sama.');
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('pin dialog set mode rejects short pin', async () => {
    const el = await mount(<PinDialog mode="set" onSuccess={() => {}} onCancel={() => {}} />);
    const [pin, confirm] = Array.from(el.querySelectorAll('input'));
    type(pin, '123');
    type(confirm, '123');
    await submit(el);
    expect(el.textContent).toContain('PIN harus 4–6 angka.');
  });

  it('pin dialog enter mode rejects wrong pin', async () => {
    await setPin('2468');
    const onSuccess = vi.fn();
    const el = await mount(<PinDialog mode="enter" onSuccess={onSuccess} onCancel={() => {}} />);
    const input = el.querySelector('input')!;
    type(input, '1111');
    await submit(el);
    expect(el.textContent).toContain('PIN salah.');
    expect(onSuccess).not.toHaveBeenCalled();
    type(input, '2468');
    await submit(el);
    expect(onSuccess).toHaveBeenCalledTimes(1);
  });
});

describe('OperatorAccess', () => {
  it('Ctrl+Shift+G opens pin dialog', async () => {
    const el = await mount(
      <OperatorAccess onUnlock={() => {}}>
        <strong>OUR.SHOOTS</strong>
      </OperatorAccess>,
    );
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    act(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'G', ctrlKey: true, shiftKey: true }));
    });
    expect(el.querySelector('[role="dialog"]')?.textContent).toContain('Panel Operator');
  });

  it('long-press 3s opens pin dialog, short press does not', async () => {
    vi.useFakeTimers();
    const el = await mount(
      <OperatorAccess onUnlock={() => {}}>
        <strong>OUR.SHOOTS</strong>
      </OperatorAccess>,
    );
    const target = el.querySelector('[data-testid="brand-logo"]')!;
    act(() => {
      target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      vi.advanceTimersByTime(1000);
      target.dispatchEvent(new Event('pointerup', { bubbles: true }));
      vi.advanceTimersByTime(3000);
    });
    expect(el.querySelector('[role="dialog"]')).toBeNull();
    act(() => {
      target.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      vi.advanceTimersByTime(3000);
    });
    expect(el.querySelector('[role="dialog"]')).not.toBeNull();
    vi.useRealTimers();
  });
});

describe('GalleryScreen', () => {
  it('gallery lists items newest first and deletes after confirm', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(el.textContent).toContain('2 foto');
    const items = el.querySelectorAll('[data-gallery-id]');
    expect(Array.from(items).map((i) => i.getAttribute('data-gallery-id'))).toEqual(['new', 'old']);
    const del = Array.from(items[0].querySelectorAll('button')).find((b) => b.textContent?.includes('Hapus'))!;
    act(() => del.click());
    expect(deleteResult).not.toHaveBeenCalled();
    const confirm = Array.from(el.querySelectorAll('[role="dialog"] button')).find((b) =>
      b.textContent?.includes('Hapus'),
    ) as HTMLButtonElement;
    await act(async () => confirm.click());
    expect(deleteResult).toHaveBeenCalledWith('new');
  });

  it('gallery closes after 60s idle', async () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    await mount(<GalleryScreen onClose={onClose} />);
    act(() => vi.advanceTimersByTime(59000));
    expect(onClose).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1000));
    expect(onClose).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });

  it('shows the security note', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    expect(el.textContent).toContain('Foto tersimpan tanpa enkripsi di browser perangkat ini.');
  });

  it('lists every built-in frame, grouped by category', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    const catalog = el.querySelector('[aria-label="Daftar frame bawaan"]')!;
    expect(catalog.querySelectorAll('[data-style-id]')).toHaveLength(STYLES.length);
    expect(catalog.textContent).toContain(`${STYLES.length} dari ${STYLES.length} frame aktif`);
    for (const cat of CATEGORIES) {
      const n = STYLES.filter((st) => st.category === cat.id).length;
      if (n) expect(catalog.textContent).toContain(`${cat.label} · ${n}`);
    }
  });

  it('switching a frame off hides it from visitors and survives a remount', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    const first = STYLES[0];
    const sw = el.querySelector<HTMLButtonElement>(`[role="switch"][aria-label="Tampilkan ${first.label} ke pengunjung"]`)!;
    expect(sw.getAttribute('aria-checked')).toBe('true');
    await act(async () => sw.click());
    expect(sw.getAttribute('aria-checked')).toBe('false');
    expect(el.querySelector(`[data-style-id="${first.id}"]`)!.textContent).toContain('Sembunyi');
    expect(el.textContent).toContain(`${STYLES.length - 1} dari ${STYLES.length} frame aktif`);
    expect(hiddenStyles().has(first.id)).toBe(true);
    await act(async () => sw.click());
    expect(hiddenStyles().has(first.id)).toBe(false);
  });

  it('opens a preview of a built-in frame and closes it', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    const first = STYLES[0];
    await act(async () => {
      (el.querySelector(`[aria-label="Lihat contoh ${first.label}"]`) as HTMLButtonElement).click();
    });
    const dialog = el.querySelector('[role="dialog"]')!;
    expect(dialog.textContent).toContain(first.label);
    expect([...dialog.querySelectorAll('[aria-pressed]')].map((b) => b.textContent)).toEqual(['Strip', '2×2', '1 foto', 'LDR']);
    await act(async () => {
      [...dialog.querySelectorAll('button')].find((b) => b.textContent === 'Tutup')!.click();
    });
    expect(el.querySelector('[role="dialog"]')).toBeNull();
  });

  it('lists custom frames with hole count and deletes after confirm', async () => {
    const el = await mount(<GalleryScreen onClose={() => {}} />);
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(el.querySelector('h2')?.textContent).toBe('Bingkai');
    expect(el.textContent).toContain('Unggah bingkai PNG');
    expect(el.querySelector('input[type="file"][accept="image/png"]')).not.toBeNull();
    const item = el.querySelector('[data-frame-id="f1"]')!;
    expect(item.textContent).toContain('Pesta');
    expect(item.textContent).toContain('3 kotak');
    const del = Array.from(item.querySelectorAll('button')).find((b) => b.textContent?.includes('Hapus'))!;
    act(() => del.click());
    const confirm = Array.from(el.querySelectorAll('[role="dialog"] button')).find((b) =>
      b.textContent?.includes('Hapus'),
    ) as HTMLButtonElement;
    await act(async () => confirm.click());
    expect(deleteFrame).toHaveBeenCalledWith('f1');
  });

  it('gallery not reachable from URL', () => {
    expect(validRoute('gallery', initialState(), true)).toBe(false);
  });
});
