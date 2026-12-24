import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { initialState, reducer, complete, validRoute } from '../domain/session';
import { applyFilter, drawBackground, drawBrandMark, drawStickers, drawTheme, stripGeometry } from '../domain/render';
import { CATEGORIES, footerExtra, getStyle, STYLES } from '../domain/styles';
import { artStyle } from '../domain/stickerFrames';
import { drawShapedPhoto } from '../domain/photoShapes';
import { STICKERS, stickerUrl } from '../domain/stickers';
import { drawingSvg } from '../domain/drawing';
import { genRoomCode, guestResultAction, mapPeerError, normalizeRoomCode, PEER_PREFIX } from '../domain/ldr';
import { runCountdown, type CountdownEvent } from '../domain/countdown';
import { mapCameraError } from '../domain/camera';
import type { CustomFrame, PhotoSlot } from '../domain/types';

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
  it('mirror defaults on, follows camera facing, and can be toggled', () => {
    let s = initialState();
    expect(s.mirror).toBe(true);
    s = reducer(s, { type: 'mirror', on: false });
    expect(s.mirror).toBe(false);
    s = reducer(s, { type: 'facing', value: 'environment' });
    expect(s.mirror).toBe(false);
    s = reducer(s, { type: 'mirror', on: true });
    expect(s.mirror).toBe(true);
    s = reducer(s, { type: 'facing', value: 'user' });
    expect(s.mirror).toBe(true);
    s = reducer(s, { type: 'facing', value: 'environment' });
    expect(s.mirror).toBe(false);
  });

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

  it('sticker gets its design color and can switch to white or black', () => {
    let s = reducer(initialState(), { type: 'addSticker', stickerId: 'circle' });
    expect(s.edits.stickers[0].color).toBe('lime');
    s = reducer(s, { type: 'addSticker', stickerId: 'arrow' });
    expect(s.edits.stickers[1].color).toBe('black');
    const uid = s.edits.stickers[0].uid;
    s = reducer(s, { type: 'updateSticker', uid, patch: { color: 'white' } });
    expect(s.edits.stickers[0].color).toBe('white');
  });

  it('a drawing becomes a movable sticker carrying its own image', () => {
    const s = reducer(initialState(), { type: 'addDrawing', src: 'data:image/png;base64,AAA' });
    expect(s.edits.stickers).toHaveLength(1);
    expect(s.edits.stickers[0].stickerId).toBe('drawing');
    expect(s.edits.stickers[0].src).toBe('data:image/png;base64,AAA');
    expect(s.edits.stickers[0].scale).toBe(1);
  });

  it('drawingSvg is null for an empty board', () => {
    expect(drawingSvg([], 1)).toBeNull();
  });

  it('drawingSvg crops strokes to a square and draws them like the doodle stickers, with outline', () => {
    const svg = drawingSvg(
      [
        { color: 'black', width: 12, points: [[100, 100], [200, 150]] },
        { color: 'white', width: 6, points: [[120, 160], [130, 170]] },
      ],
      4,
    )!;
    const [, , vw, vh] = /viewBox="([\d.-]+) ([\d.-]+) ([\d.]+) ([\d.]+)"/.exec(svg)!.slice(1).map(Number).map((n, i, a) => (i < 2 ? n : a[i]));
    expect(vw).toBe(vh);
    expect(vw).toBeGreaterThan(100);
    expect(svg).toContain('d="M100 100 L200 150"');
    expect(svg).toContain('feDisplacementMap');
    expect(svg).toContain('stroke="#161614" stroke-width="12"');
    expect(svg).toContain('stroke="#FFFFFF" stroke-width="6"');
    // outline under each line: paper under black, ink under white
    expect(svg).toMatch(/stroke="#ECE7DC" stroke-width="26.4"/);
    expect(svg).toMatch(/stroke="#161614" stroke-width="13.2"/);
  });

  it('adds, updates with clamping, and removes stickers', () => {
    let s = reducer(initialState(), { type: 'addSticker', stickerId: 'heart' });
    expect(s.edits.stickers).toHaveLength(1);
    const uid = s.edits.stickers[0].uid;

    s = reducer(s, { type: 'updateSticker', uid, patch: { x: 2, y: -1, scale: 5, rotation: 25 } });
    expect(s.edits.stickers[0].x).toBe(0.95);
    expect(s.edits.stickers[0].y).toBe(0.05);
    expect(s.edits.stickers[0].scale).toBe(2.2);
    expect(s.edits.stickers[0].rotation).toBe(25);

    s = reducer(s, { type: 'removeSticker', uid });
    expect(s.edits.stickers).toHaveLength(0);

    s = reducer(s, { type: 'addSticker', stickerId: 'sparkle' });
    s = reducer(s, { type: 'addSticker', stickerId: 'flower' });
    expect(s.edits.stickers).toHaveLength(2);
    s = reducer(s, { type: 'clearStickers' });
    expect(s.edits.stickers).toHaveLength(0);
  });

  it('theme action sets only theme', () => {
    let s = reducer(initialState(), { type: 'filter', value: 'warm' });
    s = reducer(s, { type: 'theme', value: 'film' });
    expect(s.edits.theme).toBe('film');
    expect(s.edits.filter).toBe('warm');
  });

  it('fontStyle and resetEdits keep photos', () => {
    let s = reducer(initialState(), { type: 'photo', slot: 0, photo: makeSlot('p1') });
    s = reducer(s, { type: 'fontStyle', value: 'hand' });
    s = reducer(s, { type: 'theme', value: 'noir' });
    s = reducer(s, { type: 'text', value: 'Malam Seru' });
    expect(s.edits.fontStyle).toBe('hand');
    s = reducer(s, { type: 'resetEdits' });
    expect(s.edits.fontStyle).toBe('bold');
    expect(s.edits.theme).toBe('seoul');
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

describe('filters', () => {
  function createStubCtx() {
    const grad = { addColorStop: vi.fn() };
    const imageData = { data: new Uint8ClampedArray([100, 140, 180, 255, 40, 80, 120, 255]) };
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      translate: vi.fn(),
      drawImage: vi.fn(),
      rotate: vi.fn(),
      beginPath: vi.fn(),
      closePath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      quadraticCurveTo: vi.fn(),
      ellipse: vi.fn(),
      setLineDash: vi.fn(),
      measureText: vi.fn(() => ({ width: 10 })),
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
      strokeText: vi.fn(),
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

  it('draws every style without throwing at single and strip sizes', () => {
    for (const { id } of STYLES) {
      for (const [w, h] of [
        [800, 624],
        [720, 1800],
        [1384, 1100],
        [1180, 1900],
      ]) {
        const { ctx, spy } = createStubCtx();
        expect(() => drawBackground(ctx, id, w, h), id).not.toThrow();
        expect(() => drawTheme(ctx, id, w, h), id).not.toThrow();
        expect(spy.save).toHaveBeenCalled();
      }
    }
  });

  it('sticker color changes line and halo: white line sits on a dark halo', () => {
    const black = decodeURIComponent(stickerUrl('arrow', 'black'));
    const white = decodeURIComponent(stickerUrl('arrow', 'white'));
    const lime = decodeURIComponent(stickerUrl('arrow', 'lime'));
    expect(black).toContain('stroke="#161614" stroke-width="5"');
    expect(black).toContain('stroke="#ECE7DC"');
    expect(white).toContain('stroke="#FFFFFF" stroke-width="5"');
    expect(white).toContain('stroke="#161614" stroke-width="11"');
    expect(lime).toContain('stroke="#A3E635" stroke-width="5"');
  });

  it('doodles look hand-drawn: each has its own wobble seed and a sketchy second pass', () => {
    const doodles = STICKERS.filter((s) => s.group === 'doodle');
    const seeds = doodles.map((s) => /seed="(\d+)"/.exec(stickerUrl(s.id, 'black') && decodeURIComponent(stickerUrl(s.id, 'black')))?.[1]);
    expect(seeds.every(Boolean)).toBe(true);
    expect(new Set(seeds).size).toBe(18);
    for (const s of doodles) {
      const svg = decodeURIComponent(stickerUrl(s.id, 'black'));
      expect(svg).toContain('feDisplacementMap');
      expect(svg).toMatch(/transform="rotate\(/);
    }
  });

  it('Home illustration stickers: full-color art that ignores the color choice', () => {
    expect(new Set(STICKERS.map((s) => s.id)).size).toBe(STICKERS.length);
    const retro = STICKERS.filter((s) => s.group === 'retro');
    expect(retro).toHaveLength(16);
    for (const s of retro) {
      const svg = decodeURIComponent(stickerUrl(s.id, 'black').split(',').slice(1).join(','));
      expect(svg).toMatch(/^<svg[^>]* width="100" height="100"/);
      expect(stickerUrl(s.id, 'white')).toBe(stickerUrl(s.id, 'lime'));
      expect(svg).not.toContain('NaN');
      expect(svg).not.toContain('undefined');
    }
    // ink shadow first, then the colors: the shadow pass paints every part in ink
    const rainbow = decodeURIComponent(stickerUrl('retro-rainbow', 'black'));
    expect(rainbow.indexOf('#FDE047')).toBeGreaterThan(rainbow.lastIndexOf('translate(5 6)'));
  });

  it('every doodle also comes on a torn paper scrap, in the chosen ink color', () => {
    const torn = STICKERS.filter((s) => s.group === 'torn');
    expect(torn.map((s) => s.id)).toEqual(STICKERS.filter((s) => s.group === 'doodle').map((s) => `torn-${s.id}`));
    const svg = decodeURIComponent(stickerUrl('torn-heart', 'black'));
    expect(svg).toContain('fill="#FBF8F1"');
    expect(svg).toContain('feDisplacementMap');
    expect(svg).toContain('stroke="#161614"');
    expect(svg).not.toContain('NaN');
    expect(decodeURIComponent(stickerUrl('torn-heart', 'lime'))).toContain('stroke="#A3E635"');
  });

  it('18 unique doodle line stickers, each black or lime by default', () => {
    const doodles = STICKERS.filter((s) => s.group === 'doodle');
    expect(doodles).toHaveLength(18);
    for (const s of doodles) {
      expect(['black', 'lime']).toContain(s.color);
      const svg = decodeURIComponent(stickerUrl(s.id, s.color).split(',').slice(1).join(','));
      expect(svg).toMatch(/^<svg[^>]* width="100" height="100" viewBox="0 0 100 100"/);
      expect(svg).toContain('fill="none"');
      expect(stickerUrl(s.id, s.color).startsWith('data:image/svg+xml')).toBe(true);
    }
  });

  it('draws each loaded sticker image at its position and skips missing ones', () => {
    const { ctx, spy } = createStubCtx();
    const img = {} as HTMLImageElement;
    const e = {
      ...initialState().edits,
      stickers: [
        { uid: 'a', stickerId: 'circle' as const, color: 'lime' as const, x: 0.5, y: 0.25, scale: 1, rotation: 0 },
        { uid: 'b', stickerId: 'bolt' as const, color: 'black' as const, x: 0.1, y: 0.1, scale: 1, rotation: 0 },
      ],
    };
    drawStickers(ctx, e, 800, 600, [img, null]);
    const s = 600 * 0.14;
    expect(spy.translate).toHaveBeenCalledWith(400, 150);
    expect(spy.drawImage).toHaveBeenCalledTimes(1);
    expect(spy.drawImage).toHaveBeenCalledWith(img, -s / 2, -s / 2, s, s);
  });

  it('each filter changes a pixel in its own way', () => {
    const outputs = new Set<string>();
    for (const f of ['warm', 'cool', 'bw', 'film', 'flash'] as const) {
      const { ctx, imageData } = createStubCtx();
      applyFilter(ctx, f, 2, 1);
      outputs.add(Array.from(imageData.data.slice(0, 3)).join(','));
    }
    expect(outputs.size).toBe(5);
    expect(outputs.has('100,140,180')).toBe(false);
  });
});

describe('editorial theme', () => {
  const read = async (p: string) => {
    const { readFileSync } = (await import('node:fs' as string)) as { readFileSync: (p: string, e: string) => string };
    return readFileSync(p, 'utf8');
  };
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const v = parseInt(hex.slice(i, i + 2), 16) / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };

  it('editorial tokens are applied', async () => {
    const css = await read('src/styles/app.css');
    for (const s of ['--paper: #ECE7DC', '--lime: #A3E635', '--ink: #161614', 'Anton']) expect(css).toContain(s);
    for (const s of ['backdrop-filter', 'mesh-drift', '--glass:']) expect(css).not.toContain(s);
    for (const s of ['Courier Prime', '4px 4px 0', 'kiosk-curtain', 'printer-slot']) expect(css).not.toContain(s);
    const html = await read('index.html');
    expect(html).toContain('Caveat');
    expect(html).toContain('family=Anton');
    expect(html).not.toContain('Courier+Prime');
  });

  it('primary-colored text meets AA on the soft tint', async () => {
    const css = await read('src/styles/app.css');
    expect(css).not.toMatch(/color: var\(--primary\);/);
    const tok = (n: string) => new RegExp(n + ': (#[0-9A-Fa-f]{6});').exec(css)![1];
    const [hi, lo] = [lum(tok('--primary-soft')), lum(tok('--primary-text'))];
    expect((hi + 0.05) / (lo + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('placed sticker emoji fills its button', async () => {
    const css = await read('src/styles/app.css');
    expect(css).toMatch(/\.placed-sticker img \{[^}]*width: 100%;[^}]*height: 100%;/);
  });

  it('output caption colors meet AA on each style background', () => {
    for (const st of [...STYLES, getStyle('solid:#808080'), getStyle('solid:#3A7BD5')]) {
      for (const fg of [st.ink, st.muted]) {
        const [a, b] = [lum(st.paper), lum(fg)].sort((x, y) => y - x);
        expect((a + 0.05) / (b + 0.05), st.id + ' ' + fg + ' on ' + st.paper).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('ink and muted text meet AA on paper', async () => {
    const css = await read('src/styles/app.css');
    const tok = (n: string) => new RegExp(n + ': (#[0-9A-Fa-f]{6});').exec(css)![1];
    for (const n of ['--ink', '--muted']) expect((lum(tok('--paper')) + 0.05) / (lum(tok(n)) + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('primary gradient stops meet AA with white', async () => {
    const css = await read('src/styles/app.css');
    for (const name of ['--primary', '--primary-2']) {
      const hex = new RegExp(name + ': (#[0-9A-Fa-f]{6});').exec(css)![1];
      expect((1.05 / (lum(hex) + 0.05))).toBeGreaterThanOrEqual(4.5);
    }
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

describe('frame engine', () => {
  const textCalls = () => {
    const seen: string[] = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => {
        if (k in t) return t[k];
        if (k === 'measureText') return () => ({ width: 40 });
        if (k === 'fillText') return (line: string) => seen.push(line);
        if (k.startsWith('create')) return () => ({ addColorStop() {} });
        return () => {};
      },
      set: (t, k: string, v) => ((t[k] = v), true),
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, seen };
  };

  it('under spots draw with the background, before the photos; the rest after', () => {
    const st = artStyle({ id: 't', label: 'T', category: 'casual', paper: '#FFFFFF', ink: '#000000', muted: '#333333', background: () => {},
      art: [
        { word: 'BEHIND', font: 'Chewy', color: '#000000', outline: '#000000', at: 'l', size: 0.1, under: true },
        { word: 'FRONT', font: 'Chewy', color: '#000000', outline: '#000000', at: 'r', size: 0.1 },
      ] });
    const bg = textCalls();
    st.background(bg.ctx, 720, 1000);
    const deco = textCalls();
    st.decorate(deco.ctx, 720, 1000);
    expect(bg.seen).toEqual(['BEHIND']);
    expect(deco.seen).toContain('FRONT');
    expect(deco.seen).not.toContain('BEHIND');
  });

  it('title band height comes from the style; plain styles add none', () => {
    expect(footerExtra('struk', 720)).toBe(Math.round(720 * 0.4));
    expect(footerExtra('struk', 360)).toBe(Math.round(360 * 0.4));
    expect(footerExtra('seoul', 720)).toBe(0);
  });

  it('removed frames fall back to the default style', () => {
    for (const id of ['natal', 'lebaran', 'valentine', 'polaroid', 'love-corners', 'polka-mint', 'good-vibes', 'kawaii-day', 'solid-blush', 'solid-sand', 'gold-floral', 'lace', 'winter', 'undangan', 'komik', 'love-bear', 'y2k', 'cameo'])
      expect(getStyle(id).id).toBe('seoul');
  });

  it('a lone word becomes the title in the band under the caption; several words stay put', () => {
    const one = artStyle({ id: 't1', label: 'T', category: 'casual', paper: '#FFFFFF', ink: '#000000', muted: '#333333', background: () => {},
      art: [{ word: 'Best\nDay!', font: 'Lobster', color: '#000000', outline: '#000000', at: 'br', size: 0.1, dx: 0.02, dy: 0.1, rot: -8 }] });
    expect(one.footer).toBeGreaterThan(0);
    expect(one.art?.[0]).toMatchObject({ at: 'foot', word: 'Best Day!', dx: 0, dy: 0 });
    const many = artStyle({ id: 't2', label: 'T', category: 'casual', paper: '#FFFFFF', ink: '#000000', muted: '#333333', background: () => {},
      art: [
        { word: 'HAHA', font: 'Bungee', color: '#000000', outline: '#000000', at: 'r', size: 0.1 },
        { word: 'OMG', font: 'Bungee', color: '#000000', outline: '#000000', at: 'l', size: 0.1 },
      ] });
    expect(many.art?.map((a) => a.at)).toEqual(['r', 'l']);
  });

  it('pattern frames have no caption panel: the caption gets a halo instead', () => {
    for (const st of STYLES.filter((s) => s.category === 'pola')) expect(st.captionHalo, st.id).toBe(st.paper);
  });
});

describe('photo shapes', () => {
  const recorder = () => {
    const calls: Array<[string, unknown[]]> = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : (...args: unknown[]) => void calls.push([k, args])),
      set: (t, k: string, v) => ((t[k] = v), true),
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, calls };
  };

  it('tilted photos alternate direction and the photo is painted inside the clip', () => {
    const rot = (i: number) => {
      const { ctx, calls } = recorder();
      let painted = false;
      drawShapedPhoto(ctx, () => (painted = true), { x: 0, y: 0, w: 640, h: 480 }, { shape: 'polaroid', tilt: 4 }, i);
      expect(painted).toBe(true);
      expect(calls.findIndex(([k]) => k === 'clip')).toBeGreaterThan(-1);
      return calls.find(([k]) => k === 'rotate')![1][0] as number;
    };
    expect(rot(0)).toBeCloseTo((4 * Math.PI) / 180);
    expect(rot(1)).toBeCloseTo((-4 * Math.PI) / 180);
  });

  it('stamps punch their perforations with an even-odd fill', () => {
    const { ctx, calls } = recorder();
    drawShapedPhoto(ctx, () => {}, { x: 0, y: 0, w: 640, h: 480 }, { shape: 'stamp' }, 0);
    expect(calls).toContainEqual(['fill', ['evenodd']]);
  });

  it('a plain rectangle keeps the old rounded clip', () => {
    const { ctx, calls } = recorder();
    drawShapedPhoto(ctx, () => {}, { x: 10, y: 20, w: 640, h: 480 }, undefined, 0, 12);
    expect(calls).toContainEqual(['roundRect', [-320, -240, 640, 480, 12]]);
  });

  it('a border never re-strokes the path the photo painter left (polaroid has no outline)', () => {
    const { ctx, calls } = recorder();
    drawShapedPhoto(ctx, (c) => c.stroke(), { x: 0, y: 0, w: 640, h: 480 }, { shape: 'polaroid' }, 0, 8, ['#FFFFFF', 0.01]);
    expect(calls.filter(([k]) => k === 'stroke')).toHaveLength(1);
  });
});

describe('brand mark', () => {
  const rec = () => {
    const calls: Array<[string, unknown[]]> = [];
    const ctx = new Proxy({} as Record<string, unknown>, {
      get: (t, k: string) => (k in t ? t[k] : (...args: unknown[]) => void calls.push([k, args])),
      set: (t, k: string, v) => ((t[k] = v), true),
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, calls };
  };

  it('writes a small OUR.SHOOTS in the top margin, right-aligned with the photos', async () => {
    const { ctx, calls } = rec();
    await drawBrandMark(ctx, 'tkp', 800, 40, 40);
    const [, [text, x, y]] = calls.find(([k]) => k === 'fillText')! as [string, [string, number, number]];
    expect(text).toBe('OUR.SHOOTS');
    expect(x).toBe(760);
    expect(y).toBeLessThan(40);
  });

  it('skips frames that already print OUR.SHOOTS', async () => {
    for (const id of ['seoul', 'film', 'editorial', 'noir', 'contact']) {
      const { ctx, calls } = rec();
      await drawBrandMark(ctx, id, 800, 40, 40);
      expect(calls.some(([k]) => k === 'fillText')).toBe(false);
    }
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

  it('a top margin moves the photos down and grows the strip, sides unchanged', () => {
    const g = stripGeometry(4, 'grid', 40, 24, 54, 300);
    expect(g.totalW).toBe(1384);
    expect(g.totalH).toBe(1078 + 260);
    expect(g.cells[0]).toEqual({ x: 40, y: 300 });
    expect(g.cells[3]).toEqual({ x: 704, y: 804 });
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

describe('guestResultAction', () => {
  const host = [makeSlot('h1'), makeSlot('h2')];
  const own = [makeSlot('g1'), makeSlot('g2')];

  it('classic guest gets ldrComplete with host shots as mine', () => {
    expect(guestResultAction(own, host, 2)).toEqual({ type: 'ldrComplete', mine: host, theirs: own });
  });

  it('returns null while host frames are missing', () => {
    expect(guestResultAction(own, [host[0], null], 2)).toBeNull();
  });
});

describe('custom frame edit state', () => {
  const frame: CustomFrame = {
    id: 'f1',
    name: 'Event',
    blob: new Blob(['x'], { type: 'image/png' }),
    width: 600,
    height: 1800,
    holes: [
      { x: 0, y: 0, w: 100, h: 100 },
      { x: 0, y: 200, w: 100, h: 100 },
    ],
    createdAt: 1,
  };
  const withFrame = () =>
    reducer(reducer(reducer(initialState(), { type: 'mode', mode: 'strip' }), { type: 'count', count: 2 }), {
      type: 'frame',
      frame,
    });

  it('frame action sets one default pos per hole', () => {
    const s = withFrame();
    expect(s.edits.frame?.id).toBe('f1');
    expect(s.edits.framePos).toEqual([
      { panX: 0, panY: 0, zoom: 1 },
      { panX: 0, panY: 0, zoom: 1 },
    ]);
  });

  it('framePos replaces only the given entry', () => {
    const s = reducer(withFrame(), { type: 'framePos', index: 1, pos: { panX: 0.1, panY: 0, zoom: 2 } });
    expect(s.edits.framePos[0]).toEqual({ panX: 0, panY: 0, zoom: 1 });
    expect(s.edits.framePos[1]).toEqual({ panX: 0.1, panY: 0, zoom: 2 });
  });

  it('count, mode, layout and resetEdits clear the frame', () => {
    expect(reducer(withFrame(), { type: 'count', count: 3 }).edits.frame).toBeNull();
    expect(reducer(withFrame(), { type: 'mode', mode: 'single' }).edits.frame).toBeNull();
    const four = reducer(reducer(withFrame(), { type: 'count', count: 4 }), { type: 'frame', frame });
    expect(reducer(four, { type: 'layout', value: 'grid' }).edits.frame).toBeNull();
    const reset = reducer(withFrame(), { type: 'resetEdits' });
    expect(reset.edits.frame).toBeNull();
    expect(reset.edits.framePos).toEqual([]);
  });
});

describe('style registry', () => {
  it('has unique ids and keeps the 6 classic styles', () => {
    const ids = STYLES.map((st) => st.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(STYLES.filter((st) => st.category === 'klasik').map((st) => st.id)).toEqual([
      'seoul',
      'film',
      'scrapbook',
      'editorial',
      'noir',
      'contact',
    ]);
  });

  it('offers at least 40 styles and fills every category', () => {
    expect(STYLES.length).toBeGreaterThanOrEqual(40);
    for (const c of CATEGORIES) expect(STYLES.some((st) => st.category === c.id), c.id).toBe(true);
  });

  it('every style belongs to a known category', () => {
    const cats = CATEGORIES.map((c) => c.id);
    for (const st of STYLES) expect(cats, st.id).toContain(st.category);
  });

  it('unknown ids fall back to seoul; solid ids build a plain style', () => {
    expect(getStyle('nope').id).toBe('seoul');
    const own = getStyle('solid:#112233');
    expect(own.paper).toBe('#112233');
    expect(own.category).toBe('polos');
    expect(getStyle('solid:#zzz').id).toBe('seoul');
  });
});
