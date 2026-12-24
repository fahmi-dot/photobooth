// @vitest-environment jsdom
import React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CaptureScreen } from '../screens/CaptureScreen';
import { initialState, reducer } from '../domain/session';
import type { Action } from '../domain/session';

vi.mock('../domain/countdown', () => ({ runCountdown: vi.fn(async () => {}) }));
vi.mock('../domain/camera', async (orig) => ({
  ...(await orig<typeof import('../domain/camera')>()),
  captureFrame: vi.fn(async () => ({ id: `p${Math.random()}`, blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 })),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;

const fakeStream = () => ({ getTracks: () => [{ stop: vi.fn() }] }) as unknown as MediaStream;

beforeEach(() => {
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: {
      getUserMedia: vi.fn(() => new Promise((r) => setTimeout(() => r(fakeStream()), 5))),
      enumerateDevices: vi.fn(async () => [{ kind: 'videoinput', deviceId: 'a' }]),
    },
  });
  // Like a real browser: a pending play() is interrupted when a new stream is loaded.
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function (this: HTMLMediaElement) {
    const src = this.srcObject;
    return new Promise<void>((resolve, reject) =>
      setTimeout(() => (this.srcObject === src ? resolve() : reject(new DOMException('interrupted', 'AbortError'))), 20),
    );
  });
});

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  vi.restoreAllMocks();
});

it('first open under StrictMode shows the camera, not a camera error', async () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  act(() => {
    root!.render(
      <React.StrictMode>
        <CaptureScreen s={{ ...initialState(), screen: 'capture' }} d={() => {}} nav={() => {}} />
      </React.StrictMode>,
    );
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 120));
  });
  expect(container.querySelector('.error-overlay')).toBeNull();
  expect(container.querySelector('.mirror-toggle')).not.toBeNull();
});

async function openStrip(dispatched: Action[]) {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const s = { ...reducer(initialState(), { type: 'mode', mode: 'strip' }), screen: 'capture' as const };
  act(() => {
    root!.render(<CaptureScreen s={s} d={(a) => dispatched.push(a)} nav={() => {}} />);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 80));
  });
  const button = (label: string) =>
    Array.from(container!.querySelectorAll('button')).find((b) => b.textContent?.includes(label)) as HTMLButtonElement | undefined;
  const click = async (label: string) => {
    await act(async () => {
      button(label)!.click();
      await new Promise((r) => setTimeout(r, 10));
    });
  };
  return { button, click };
}

it('a shot waits for review: Ulang drops it, Lanjut foto 2 keeps it', async () => {
  const dispatched: Action[] = [];
  const { button, click } = await openStrip(dispatched);
  await click('Ambil foto');
  expect(dispatched.filter((a) => a.type === 'photo')).toHaveLength(0);
  expect(container!.querySelector('.shot-review img')).not.toBeNull();
  expect(button('Ambil foto')!.disabled).toBe(true);

  await click('Ulang');
  expect(container!.querySelector('.shot-review')).toBeNull();
  expect(dispatched.filter((a) => a.type === 'photo')).toHaveLength(0);

  await click('Ambil foto');
  await click('Lanjut foto 2');
  const photos = dispatched.filter((a) => a.type === 'photo');
  expect(photos).toHaveLength(1);
  expect(photos[0]).toMatchObject({ slot: 0 });
  expect(container!.querySelector('.shot-review')).toBeNull();
});

it('the camera opens once, even when the app re-renders with a new dispatch function', async () => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const s = { ...initialState(), screen: 'capture' as const };
  act(() => {
    root!.render(<CaptureScreen s={s} d={() => {}} nav={() => {}} />);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 60));
  });
  for (let i = 0; i < 3; i++) {
    act(() => {
      root!.render(<CaptureScreen s={{ ...s }} d={() => {}} nav={() => {}} />);
    });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
  }
  expect(navigator.mediaDevices.getUserMedia).toHaveBeenCalledTimes(1);
});
