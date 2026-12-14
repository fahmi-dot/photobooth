import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initialState, reducer, complete, validRoute } from '../domain/session';
import { FRAME_OVERLAYS, drawFrameOverlay } from '../domain/frameOverlays';
import { applyFilter, stripGeometry } from '../domain/render';
import { genRoomCode, mapPeerError, normalizeRoomCode, PEER_PREFIX } from '../domain/ldr';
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
    s = reducer(s, { type: 'addSticker', stickerId: 'sparkle' });
    const reset = reducer(s, { type: 'restart' });
    expect(reset.screen).toBe('home');
    expect(reset.mode).toBe('single');
    expect(reset.slots).toEqual([null]);
    expect(reset.edits.stickers).toEqual([]);
    expect(reset.finalized).toBe(false);
  });

  it('adds, updates with clamping, and removes stickers', () => {
    let s = reducer(initialState(), { type: 'addSticker', stickerId: 'crown' });
    expect(s.edits.stickers).toHaveLength(1);
    const uid = s.edits.stickers[0].uid;

    s = reducer(s, { type: 'updateSticker', uid, patch: { x: 2, y: -1, scale: 5, rotation: 25 } });
    expect(s.edits.stickers[0].x).toBe(0.95);
    expect(s.edits.stickers[0].y).toBe(0.05);
    expect(s.edits.stickers[0].scale).toBe(2.2);
    expect(s.edits.stickers[0].rotation).toBe(25);

    s = reducer(s, { type: 'removeSticker', uid });
    expect(s.edits.stickers).toHaveLength(0);

    s = reducer(s, { type: 'addSticker', stickerId: 'heart' });
    s = reducer(s, { type: 'addSticker', stickerId: 'star' });
    expect(s.edits.stickers).toHaveLength(2);
    s = reducer(s, { type: 'clearStickers' });
    expect(s.edits.stickers).toHaveLength(0);
  });

  it('updates border, pattern, and preset customization', () => {
    let s = initialState();
    s = reducer(s, { type: 'borderStyle', value: 'dashed' });
    s = reducer(s, { type: 'borderColor', value: '#EF476F' });
    s = reducer(s, { type: 'borderWidth', value: 'thick' });
    s = reducer(s, { type: 'pattern', value: 'confetti' });
    s = reducer(s, { type: 'roundedCorners', value: false });

    expect(s.edits.borderStyle).toBe('dashed');
    expect(s.edits.borderColor).toBe('#EF476F');
    expect(s.edits.borderWidth).toBe('thick');
    expect(s.edits.pattern).toBe('confetti');
    expect(s.edits.roundedCorners).toBe(false);

    s = reducer(s, {
      type: 'applyPreset',
      patch: { filter: 'bw', borderStyle: 'solid', pattern: 'plain' },
    });
    expect(s.edits.filter).toBe('bw');
    expect(s.edits.borderStyle).toBe('solid');
    expect(s.edits.pattern).toBe('plain');
  });

  it('handles frameOverlay, fontStyle, and resetEdits without dropping photos', () => {
    let s = reducer(initialState(), { type: 'photo', slot: 0, photo: makeSlot('p1') });
    s = reducer(s, { type: 'frameOverlay', value: 'filmstrip' });
    s = reducer(s, { type: 'fontStyle', value: 'serif' });
    s = reducer(s, { type: 'filter', value: 'cyber' });
    s = reducer(s, { type: 'text', value: 'Malam Seru' });

    expect(s.edits.frameOverlay).toBe('filmstrip');
    expect(s.edits.fontStyle).toBe('serif');
    expect(s.edits.filter).toBe('cyber');

    s = reducer(s, { type: 'resetEdits' });
    expect(s.edits.frameOverlay).toBe('none');
    expect(s.edits.fontStyle).toBe('modern');
    expect(s.edits.filter).toBe('normal');
    expect(s.edits.text).toBe('');
    expect(s.slots[0]?.id).toBe('p1');
  });

  it('handles LDR mode, roomCode, ldrComplete, and route guards', () => {
    let s = reducer(initialState(), { type: 'mode', mode: 'ldr' });
    expect(s.shotCount).toBe(4);
    expect(s.slots).toHaveLength(4);
    expect(s.partnerSlots).toHaveLength(4);
    expect(complete(s)).toBe(false);
    expect(validRoute('ldr', s, false)).toBe(false);
    expect(validRoute('ldr', s, true)).toBe(true);

    s = reducer(s, { type: 'roomCode', value: 'ab-12!cd9' });
    expect(s.roomCode).toBe('AB12CD');

    const mine = [makeSlot('m1'), makeSlot('m2')];
    const theirs = [makeSlot('t1'), makeSlot('t2')];
    s = reducer(s, { type: 'ldrComplete', mine, theirs });
    expect(s.shotCount).toBe(2);
    expect(complete(s)).toBe(true);
    expect(s.edits.text).toBe('Kita, walau jauh ♥');
    expect(s.edits.includeDate).toBe(true);
    expect(validRoute('preview', s)).toBe(true);
  });
});

describe('ldr helpers', () => {
  it('generates 6-char room codes, normalizes input, and maps PeerJS errors', () => {
    const code = genRoomCode();
    expect(code).toMatch(/^[A-Z2-9]{6}$/);
    expect(PEER_PREFIX).toBe('pbooth-ldr-');
    expect(normalizeRoomCode(' a1b-2c3d ')).toBe('A1B2C3');
    expect(mapPeerError('peer-unavailable')).toContain('Room tidak ditemukan');
    expect(mapPeerError('network')).toContain('PeerJS');
    expect(mapPeerError('browser-incompatible')).toContain('WebRTC');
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
      title: 'Izin kamera diperlukan',
      message: 'Kami perlu izin kamera untuk memotret. Izinkan kamera di pengaturan browser, lalu coba lagi.',
    });
    expect(mapCameraError(new DOMException('missing', 'NotFoundError'))).toEqual({
      kind: 'no-camera',
      title: 'Kamera tidak ditemukan',
      message: 'Kamera tidak ditemukan di perangkat ini.',
    });
    expect(mapCameraError(new DOMException('busy', 'NotReadableError'))).toEqual({
      kind: 'camera-init',
      title: 'Kamera sedang digunakan',
      message: 'Kamera sedang dipakai aplikasi lain. Tutup aplikasi tersebut, lalu coba lagi.',
    });
    expect(mapCameraError(new Error('unknown'))).toEqual({
      kind: 'unexpected',
      title: 'Kamera bermasalah',
      message: 'Terjadi masalah. Coba lagi atau kembali ke Beranda.',
    });
  });
});

describe('frameOverlays and unique filters', () => {
  function createStubCtx() {
    const grad = { addColorStop: vi.fn() };
    const imageData = { data: new Uint8ClampedArray([100, 140, 180, 255, 40, 80, 120, 255]) };
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      bezierCurveTo: vi.fn(),
      arc: vi.fn(),
      rect: vi.fn(),
      roundRect: vi.fn(),
      fill: vi.fn(),
      stroke: vi.fn(),
      clip: vi.fn(),
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      createLinearGradient: vi.fn(() => grad),
      createRadialGradient: vi.fn(() => grad),
      getImageData: vi.fn(() => imageData),
      putImageData: vi.fn(),
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      lineCap: 'butt',
      font: '',
      textAlign: 'left',
      textBaseline: 'alphabetic',
      shadowColor: '',
      shadowBlur: 0,
      shadowOffsetY: 0,
    };
    return { ctx: ctx as unknown as CanvasRenderingContext2D, spy: ctx, imageData };
  }

  it('draws every registered frame overlay without throwing', () => {
    expect(FRAME_OVERLAYS.length).toBeGreaterThanOrEqual(9);
    for (const ov of FRAME_OVERLAYS) {
      const { ctx, spy } = createStubCtx();
      expect(() =>
        drawFrameOverlay(ctx, ov.id, 30, 30, 640, 480, { slotIndex: 1, roundedCorners: true }),
      ).not.toThrow();
      if (ov.id !== 'none') {
        expect(spy.save).toHaveBeenCalled();
        expect(spy.restore).toHaveBeenCalled();
      }
    }
  });

  it('applies unique filters (dreamy, film, golden, cyber) on image data', () => {
    for (const f of ['dreamy', 'film', 'golden', 'cyber'] as const) {
      const { ctx, spy } = createStubCtx();
      applyFilter(ctx, f, 2, 1);
      expect(spy.getImageData).toHaveBeenCalledWith(0, 0, 2, 1);
      expect(spy.putImageData).toHaveBeenCalled();
    }
  });
});

describe('retro theme', () => {
  it('retro tokens are applied', async () => {
    const { readFileSync } = (await import('node:fs' as string)) as { readFileSync: (p: string, e: string) => string };
    const css = readFileSync('src/styles/app.css', 'utf8');
    for (const s of ['--primary: #C0392B', '--canvas: #F5EBE0', '--surface: #FFF9F2', '--ink: #2C3E50', 'Courier Prime']) {
      expect(css).toContain(s);
    }
    for (const s of ['#6D28D9', '#5B21B6', 'backdrop-filter']) {
      expect(css).not.toContain(s);
    }
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('Courier+Prime');
    expect(html).not.toContain('Space+Grotesk');
  });
});

describe('strip layout', () => {
  const four = () => reducer(reducer(initialState(), { type: 'mode', mode: 'strip' }), { type: 'count', count: 4 });

  it('layout grid requires 4 shots', () => {
    let s = reducer(four(), { type: 'layout', value: 'grid' });
    expect(s.layout).toBe('grid');
    s = reducer(s, { type: 'count', count: 3 });
    expect(s.layout).toBe('strip');
  });

  it('layout grid ignored below 4 shots', () => {
    const s3 = reducer(initialState(), { type: 'mode', mode: 'strip' });
    expect(reducer(s3, { type: 'layout', value: 'grid' }).layout).toBe('strip');
  });

  it('mode change resets layout', () => {
    const g = reducer(four(), { type: 'layout', value: 'grid' });
    expect(reducer(g, { type: 'mode', mode: 'single' }).layout).toBe('strip');
  });

  it('count 4 keeps grid layout', () => {
    const g = reducer(four(), { type: 'layout', value: 'grid' });
    expect(reducer(g, { type: 'count', count: 4 }).layout).toBe('grid');
  });
});

describe('stripGeometry', () => {
  it('lays out a 2x2 grid', () => {
    const g = stripGeometry(4, 'grid', 40, 24, 54);
    expect(g.totalW).toBe(1384);
    expect(g.totalH).toBe(1078);
    expect(g.cells).toEqual([
      { x: 40, y: 40 },
      { x: 704, y: 40 },
      { x: 40, y: 544 },
      { x: 704, y: 544 },
    ]);
  });

  it('keeps vertical strip math', () => {
    const g = stripGeometry(3, 'strip', 40, 24, 54);
    expect(g.totalW).toBe(720);
    expect(g.totalH).toBe(1582);
    expect(g.cells[2]).toEqual({ x: 40, y: 1048 });
  });
});

describe('review fixes', () => {
  it('retake keeps sessionId, restart changes it', () => {
    const slot = (id: string): PhotoSlot => ({ id, blob: new Blob(['x']), capturedAt: 1, width: 1, height: 1 });
    let s = reducer(initialState(), { type: 'photo', slot: 0, photo: slot('a') });
    const id = s.sessionId;
    expect(id).toBeTruthy();
    s = reducer(s, { type: 'photo', slot: 0, photo: slot('b') });
    expect(s.sessionId).toBe(id);
    expect(reducer(s, { type: 'restart' }).sessionId).not.toBe(id);
  });

  it('idle warning bar meets AA contrast', async () => {
    const { readFileSync } = (await import('node:fs' as string)) as { readFileSync: (p: string, e: string) => string };
    const css = readFileSync('src/styles/app.css', 'utf8');
    const block = css.slice(css.lastIndexOf('.idle-warning {'));
    const tokens: Record<string, string> = {};
    for (const m of css.matchAll(/(--[a-z-]+): (#[0-9A-Fa-f]{6});/g)) tokens[m[1]] ??= m[2];
    const resolve = (v: string) => (v.startsWith('var(') ? tokens[v.slice(4, -1)] : v);
    const bg = resolve(/\n  background: ([^;]+);/.exec(block)![1]);
    const fg = resolve(/\n  color: ([^;]+);/.exec(block)![1]);
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [lum(bg), lum(fg)].sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('session id on new session', () => {
  it('mode or count change starts a new sessionId', () => {
    const s = initialState();
    expect(reducer(s, { type: 'mode', mode: 'strip' }).sessionId).not.toBe(s.sessionId);
    expect(reducer(s, { type: 'count', count: 4 }).sessionId).not.toBe(s.sessionId);
  });
});
