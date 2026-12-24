// @vitest-environment jsdom
import React from 'react';
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { CaptureScreen } from '../screens/CaptureScreen';
import { initialState } from '../domain/session';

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
  expect(container.querySelector('[aria-label="Mirror kamera"]')).not.toBeNull();
});
