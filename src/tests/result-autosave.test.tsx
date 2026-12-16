// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { initialState } from '../domain/session';
import type { SessionState } from '../domain/types';

vi.mock('../domain/render', () => {
  const canvas = { width: 10, height: 10, toDataURL: () => 'data:image/png;base64,AA' };
  return {
    renderPhoto: vi.fn(async () => canvas),
    renderStrip: vi.fn(async () => canvas),
    renderLdrStrip: vi.fn(async () => canvas),
    canvasToBlob: vi.fn(async () => new Blob(['png'], { type: 'image/png' })),
  };
});
vi.mock('../domain/gallery', () => ({
  hasPin: vi.fn(() => true),
  saveResult: vi.fn(async () => {}),
}));

import { ResultScreen } from '../screens/ResultScreen';
import { hasPin, saveResult } from '../domain/gallery';

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLDivElement | null = null;
const slot = { id: 's1', blob: new Blob(['x'], { type: 'image/jpeg' }), capturedAt: 1, width: 640, height: 480 };
const state: SessionState = { ...initialState(), screen: 'result', slots: [slot] };

async function mountResult() {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root!.render(<ResultScreen s={state} d={() => {}} nav={() => {}} />);
  });
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  return container;
}

beforeEach(() => vi.mocked(saveResult).mockClear());
afterEach(() => {
  act(() => root?.unmount());
  container?.remove();
  root = null;
  container = null;
});

describe('result auto-save', () => {
  it('result auto-saves once per render with session id', async () => {
    await mountResult();
    expect(saveResult).toHaveBeenCalledTimes(1);
    const item = vi.mocked(saveResult).mock.calls[0][0];
    expect(item.id).toBe(state.sessionId);
    expect(item.mode).toBe('single');
    expect(item.blob.type).toBe('image/png');
  });

  it('saveResult with same id overwrites', async () => {
    await mountResult();
    act(() => root!.unmount());
    container!.remove();
    await mountResult();
    const ids = vi.mocked(saveResult).mock.calls.map((c) => c[0].id);
    expect(ids).toEqual([state.sessionId, state.sessionId]);
  });

  it('no auto-save before a PIN exists', async () => {
    vi.mocked(hasPin).mockReturnValueOnce(false);
    await mountResult();
    expect(saveResult).not.toHaveBeenCalled();
  });

  it('auto-save failure is swallowed', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.mocked(saveResult).mockRejectedValueOnce(new Error('quota'));
    const el = await mountResult();
    expect(el.querySelector('[role="alert"]')).toBeNull();
    const download = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Unduh'));
    expect(download?.disabled).toBe(false);
    warn.mockRestore();
  });
});
