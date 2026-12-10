import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initialState, reducer, complete, validRoute } from '../domain/session';
import { runCountdown, type CountdownEvent } from '../domain/countdown';
import { mapCameraError } from '../domain/camera';
import type { PhotoSlot } from '../domain/types';

function makeSlot(id: string): PhotoSlot {
  return {
    id,
    blob: new Blob(['x'], { type: 'image/jpeg' }),
    capturedAt: Date.now(),
    width: 640,
    height: 480,
  };
}

describe('session', () => {
  it('switches strip count and keeps invariant', () => {
    let s = initialState();
    s = reducer(s, { type: 'mode', mode: 'strip' });
    s = reducer(s, { type: 'count', count: 4 });
    expect(s.slots).toHaveLength(4);
    expect(complete(s)).toBe(false);
  });

  it('bounds Unicode text while preserving spaces', () => {
    const withSpaces = reducer(initialState(), { type: 'text', value: 'Halo dunia ' });
    expect(withSpaces.edits.text).toBe('Halo dunia ');

    const bounded = reducer(initialState(), { type: 'text', value: ' x'.repeat(50) });
    expect(Array.from(bounded.edits.text)).toHaveLength(80);
  });

  it('completes single and strip retake flows accurately', () => {
    let s = reducer(initialState(), { type: 'mode', mode: 'strip' });
    s = reducer(s, { type: 'photo', slot: 0, photo: makeSlot('1') });
    s = reducer(s, { type: 'photo', slot: 1, photo: makeSlot('2') });
    s = reducer(s, { type: 'photo', slot: 2, photo: makeSlot('3') });
    expect(complete(s)).toBe(true);

    s = reducer(s, { type: 'active', slot: 0 });
    s = reducer(s, { type: 'photo', slot: 0, photo: makeSlot('1-retake') });
    expect(s.activeSlot).toBeNull();
    expect(s.slots[0]?.id).toBe('1-retake');
    expect(complete(s)).toBe(true);
  });

  it('enforces route guards for home, capture, preview, and result', () => {
    const s = initialState();
    expect(validRoute('home', s)).toBe(true);
    expect(validRoute('capture', s, false)).toBe(false);
    expect(validRoute('capture', s, true)).toBe(true);
    expect(validRoute('preview', s)).toBe(false);
    expect(validRoute('result', s)).toBe(false);

    const filled = reducer(s, { type: 'photo', slot: 0, photo: makeSlot('a') });
    expect(validRoute('preview', filled)).toBe(true);
    expect(validRoute('result', filled)).toBe(false);

    const finalized = reducer(filled, { type: 'finalize' });
    expect(validRoute('result', finalized)).toBe(true);
  });

  it('restart clears session', () => {
    let s = reducer(initialState(), { type: 'mode', mode: 'strip' });
    s = reducer(s, { type: 'photo', slot: 0, photo: makeSlot('1') });
    const reset = reducer(s, { type: 'restart' });
    expect(reset.screen).toBe('home');
    expect(reset.mode).toBe('single');
    expect(reset.slots).toEqual([null]);
    expect(reset.finalized).toBe(false);
  });
});

describe('countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('emits 3, 2, 1 at one-second intervals before captured', async () => {
    const events: CountdownEvent[] = [];
    const controller = new AbortController();
    const promise = runCountdown((e) => events.push(e), controller.signal);

    expect(events).toEqual([3]);

    await vi.advanceTimersByTimeAsync(1000);
    expect(events).toEqual([3, 2]);

    await vi.advanceTimersByTimeAsync(1000);
    expect(events).toEqual([3, 2, 1]);

    await vi.advanceTimersByTimeAsync(1000);
    await promise;
    expect(events).toEqual([3, 2, 1, 'captured']);
  });

  it('stops cleanly when aborted without emitting captured', async () => {
    const events: CountdownEvent[] = [];
    const controller = new AbortController();
    const promise = runCountdown((e) => events.push(e), controller.signal);

    expect(events).toEqual([3]);
    await vi.advanceTimersByTimeAsync(1000);
    expect(events).toEqual([3, 2]);

    controller.abort();
    await promise;
    await vi.advanceTimersByTimeAsync(3000);
    expect(events).toEqual([3, 2]);
  });
});

describe('camera error mapping', () => {
  it('maps permission, missing camera, in-use camera, and unexpected errors to Indonesian messages', () => {
    expect(mapCameraError(new DOMException('denied', 'NotAllowedError'))).toEqual({
      kind: 'permission-denied',
      message: 'Kami perlu izin kamera untuk memotret. Izinkan kamera di pengaturan browser, lalu coba lagi.',
    });
    expect(mapCameraError(new DOMException('missing', 'NotFoundError'))).toEqual({
      kind: 'no-camera',
      message: 'Kamera tidak ditemukan di perangkat ini.',
    });
    expect(mapCameraError(new DOMException('busy', 'NotReadableError'))).toEqual({
      kind: 'camera-init',
      message: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.',
    });
    expect(mapCameraError(new Error('unknown'))).toEqual({
      kind: 'unexpected',
      message: 'Terjadi masalah. Coba lagi atau kembali ke Beranda.',
    });
  });
});
