// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, vi, afterEach } from 'vitest';
import { initialState } from '../domain/session';
import type { SessionState } from '../domain/types';

vi.mock('../domain/render', () => {
  const canvas = { width: 10, height: 10, toDataURL: () => 'data:image/png;base64,AA' };
  return {
    renderPhoto: vi.fn(async () => canvas),
    renderStrip: vi.fn(async () => canvas),
    renderLdrStrip: vi.fn(async () => canvas),
    renderFramed: vi.fn(async () => canvas),
    canvasToBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
  };
});

import { ResultScreen } from '../screens/ResultScreen';
import { forgetVisitorPhotos } from '../domain/gallery';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;
const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };

afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
  vi.unstubAllGlobals();
});

describe('visitor photos are not stored', () => {
  it('the result screen never opens browser storage, even with an operator PIN set', async () => {
    const open = vi.fn();
    vi.stubGlobal('indexedDB', { open });
    localStorage.setItem('ourshoots.pinHash', 'x');
    const state: SessionState = { ...initialState(), screen: 'result', slots: [slot] };
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    await act(async () => root!.render(<ResultScreen s={state} d={() => {}} nav={() => {}} />));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(open).not.toHaveBeenCalled();
    localStorage.clear();
  });

  it('old saved photos are wiped from the results store', async () => {
    const cleared: string[] = [];
    const db = {
      objectStoreNames: { contains: () => true },
      close: vi.fn(),
      transaction: (name: string) => {
        const tx = {
          oncomplete: null as null | (() => void),
          objectStore: () => ({
            clear: () => {
              cleared.push(name);
              setTimeout(() => tx.oncomplete?.(), 0);
              return { result: undefined };
            },
          }),
        };
        return tx;
      },
    };
    vi.stubGlobal('indexedDB', {
      open: () => {
        const req = { result: db, onsuccess: null as null | (() => void) };
        setTimeout(() => req.onsuccess?.(), 0);
        return req;
      },
    });
    await forgetVisitorPhotos();
    expect(cleared).toEqual(['results']);
  });
});
