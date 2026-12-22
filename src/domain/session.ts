import { DEFAULT_FRAME_POS, type FramePos } from './frames';
import { stickerDefaultColor } from './stickers';
import type {
  CaptionFontStyle,
  CaptureMode,
  CustomFrame,
  FilterId,
  OutputFormat,
  PhotoSlot,
  Screen,
  SessionState,
  StickerId,
  StickerPlacement,
  StripLayout,
  ThemeId,
} from './types';

export const today = (): string => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

const newId = (prefix: string) =>
  typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${prefix}-${Date.now()}-${Math.random()}`;

export const initialState = (): SessionState => ({
  screen: 'home',
  mode: 'single',
  shotCount: 1,
  layout: 'strip',
  sessionId: newId('ses'),
  slots: [null],
  partnerSlots: [null],
  activeSlot: null,
  facing: 'user',
  mirror: true,
  countdownSeconds: 3,
  roomCode: '',
  ldrMerge: false,
  edits: {
    filter: 'normal',
    theme: 'seoul',
    stickers: [],
    text: '',
    fontStyle: 'bold',
    includeDate: false,
    dateText: today(),
    frame: null,
    framePos: [],
  },
  outputFormat: 'png',
  finalized: false,
  error: null,
});

export type Action =
  | { type: 'mode'; mode: CaptureMode }
  | { type: 'count'; count: 2 | 3 | 4 }
  | { type: 'layout'; value: StripLayout }
  | { type: 'countdown'; seconds: 3 | 5 }
  | { type: 'roomCode'; value: string }
  | { type: 'navigate'; screen: Screen }
  | { type: 'photo'; slot: number; photo: PhotoSlot }
  | { type: 'ldrComplete'; mine: PhotoSlot[]; theirs: PhotoSlot[] }
  | { type: 'ldrMerge'; on: boolean }
  | { type: 'togetherComplete'; merged: PhotoSlot[] }
  | { type: 'filter'; value: FilterId }
  | { type: 'theme'; value: ThemeId }
  | { type: 'frame'; frame: CustomFrame | null }
  | { type: 'framePos'; index: number; pos: FramePos }
  | { type: 'addSticker'; stickerId: StickerId }
  | { type: 'updateSticker'; uid: string; patch: Partial<Omit<StickerPlacement, 'uid' | 'stickerId'>> }
  | { type: 'removeSticker'; uid: string }
  | { type: 'clearStickers' }
  | { type: 'addDrawing'; src: string }
  | { type: 'text'; value: string }
  | { type: 'fontStyle'; value: CaptionFontStyle }
  | { type: 'date'; value: boolean }
  | { type: 'resetEdits' }
  | { type: 'format'; value: OutputFormat }
  | { type: 'error'; value: string | null }
  | { type: 'active'; slot: number | null }
  | { type: 'facing'; value: 'user' | 'environment' }
  | { type: 'mirror'; on: boolean }
  | { type: 'finalize' }
  | { type: 'restart' };

// a frame fits one photo count and layout; drop it when those change
const noFrame = (s: SessionState): SessionState => ({ ...s, edits: { ...s.edits, frame: null, framePos: [] } });

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

export function reducer(s: SessionState, a: Action): SessionState {
  switch (a.type) {
    case 'mode': {
      const shotCount = a.mode === 'single' ? 1 : a.mode === 'ldr' ? 4 : 3;
      return {
        ...noFrame(s),
        mode: a.mode,
        shotCount,
        layout: 'strip',
        sessionId: newId('ses'),
        slots: Array(shotCount).fill(null),
        partnerSlots: Array(shotCount).fill(null),
        activeSlot: null,
        finalized: false,
        screen: 'home',
        error: null,
        ldrMerge: false,
      };
    }
    case 'count':
      return {
        ...noFrame(s),
        shotCount: a.count,
        layout: a.count === 4 ? s.layout : 'strip',
        sessionId: newId('ses'),
        slots: Array(a.count).fill(null),
        partnerSlots: Array(a.count).fill(null),
        activeSlot: null,
        finalized: false,
      };
    case 'layout':
      return s.mode === 'strip' && s.shotCount === 4 && s.layout !== a.value ? { ...noFrame(s), layout: a.value } : s;
    case 'countdown':
      return { ...s, countdownSeconds: a.seconds };
    case 'roomCode':
      return {
        ...s,
        roomCode: a.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6),
      };
    case 'navigate':
      return {
        ...s,
        screen: a.screen,
        error: null,
      };
    case 'photo': {
      const slots = [...s.slots];
      slots[a.slot] = a.photo;
      return {
        ...s,
        slots,
        activeSlot: null,
        finalized: false,
        error: null,
      };
    }
    case 'ldrMerge':
      return { ...s, ldrMerge: a.on };
    case 'togetherComplete': {
      const n = a.merged.length as 2 | 3 | 4;
      return {
        ...s,
        mode: 'strip',
        layout: 'strip',
        shotCount: n,
        slots: a.merged,
        partnerSlots: Array(n).fill(null),
        activeSlot: null,
        finalized: false,
        error: null,
        ldrMerge: true,
        edits: { ...s.edits, text: s.edits.text || 'Kita, walau jauh ♥', includeDate: true },
      };
    }
    case 'ldrComplete': {
      const count = a.mine.length as 2 | 3 | 4;
      return {
        ...s,
        mode: 'ldr',
        shotCount: count,
        slots: a.mine,
        partnerSlots: a.theirs,
        activeSlot: null,
        finalized: false,
        error: null,
        edits: {
          ...s.edits,
          text: s.edits.text || 'Kita, walau jauh ♥',
          includeDate: true,
        },
      };
    }
    case 'filter':
      return { ...s, edits: { ...s.edits, filter: a.value } };
    case 'theme':
      return { ...s, edits: { ...s.edits, theme: a.value } };
    case 'frame':
      return {
        ...s,
        edits: { ...s.edits, frame: a.frame, framePos: a.frame ? a.frame.holes.map(() => DEFAULT_FRAME_POS) : [] },
      };
    case 'framePos':
      return {
        ...s,
        edits: { ...s.edits, framePos: s.edits.framePos.map((p, i) => (i === a.index ? a.pos : p)) },
      };
    case 'addSticker':
    case 'addDrawing': {
      if (s.edits.stickers.length >= 16) return s;
      const offset = (s.edits.stickers.length % 5) * 0.06 - 0.12;
      const next: StickerPlacement = {
        uid: newId('stk'),
        ...(a.type === 'addSticker'
          ? { stickerId: a.stickerId, color: stickerDefaultColor(a.stickerId) }
          : { stickerId: 'drawing' as const, src: a.src, color: 'black' as const }),
        x: clamp(0.5 + offset, 0.12, 0.88),
        y: clamp(0.45 + (s.edits.stickers.length % 3) * 0.06 - 0.06, 0.12, 0.88),
        scale: 1,
        rotation: 0,
      };
      return {
        ...s,
        edits: {
          ...s.edits,
          stickers: [...s.edits.stickers, next],
        },
      };
    }
    case 'updateSticker':
      return {
        ...s,
        edits: {
          ...s.edits,
          stickers: s.edits.stickers.map((item) =>
            item.uid === a.uid
              ? {
                  ...item,
                  x: a.patch.x !== undefined ? clamp(a.patch.x, 0.05, 0.95) : item.x,
                  y: a.patch.y !== undefined ? clamp(a.patch.y, 0.05, 0.95) : item.y,
                  scale: a.patch.scale !== undefined ? clamp(a.patch.scale, 0.5, 2.2) : item.scale,
                  rotation: a.patch.rotation !== undefined ? clamp(a.patch.rotation, -180, 180) : item.rotation,
                  color: a.patch.color ?? item.color,
                }
              : item,
          ),
        },
      };
    case 'removeSticker':
      return {
        ...s,
        edits: {
          ...s.edits,
          stickers: s.edits.stickers.filter((item) => item.uid !== a.uid),
        },
      };
    case 'clearStickers':
      return {
        ...s,
        edits: {
          ...s.edits,
          stickers: [],
        },
      };
    case 'text':
      return {
        ...s,
        edits: {
          ...s.edits,
          text: Array.from(a.value).slice(0, 80).join(''),
        },
      };
    case 'fontStyle':
      return { ...s, edits: { ...s.edits, fontStyle: a.value } };
    case 'date':
      return { ...s, edits: { ...s.edits, includeDate: a.value } };
    case 'resetEdits':
      return {
        ...s,
        edits: initialState().edits,
      };
    case 'format':
      return { ...s, outputFormat: a.value };
    case 'error':
      return { ...s, error: a.value };
    case 'active':
      return { ...s, activeSlot: a.slot };
    case 'facing':
      // each camera starts at its natural default: front mirrored, rear not
      return { ...s, facing: a.value, mirror: a.value === 'user' };
    case 'mirror':
      return { ...s, mirror: a.on };
    case 'finalize':
      return { ...s, finalized: complete(s) };
    case 'restart':
      return initialState();
    default:
      return s;
  }
}

export const complete = (s: SessionState): boolean => {
  if (s.mode === 'ldr') {
    return (
      s.slots.length > 0 &&
      s.slots.every(Boolean) &&
      s.partnerSlots.length === s.slots.length &&
      s.partnerSlots.every(Boolean)
    );
  }
  return s.slots.every(Boolean);
};

export const validRoute = (screen: Screen, s: SessionState, allowCaptureStart = false): boolean => {
  if (screen === 'home') return true;
  if (screen === 'capture') {
    return allowCaptureStart || s.screen === 'capture' || s.screen === 'preview';
  }
  if (screen === 'ldr') {
    return allowCaptureStart || s.screen === 'ldr' || (s.mode === 'ldr' && s.screen === 'preview');
  }
  if (screen === 'preview') return complete(s);
  if (screen === 'result') return complete(s) && s.finalized;
  return false;
};
