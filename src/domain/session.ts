import type {
  BorderStyle,
  BorderWidth,
  CaptionFontStyle,
  CaptureMode,
  FilterId,
  FrameOverlayId,
  FramePattern,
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

export const THEME_DEFAULTS: Record<
  ThemeId,
  { borderColor: string; borderStyle: BorderStyle; pattern: FramePattern; textColor: string }
> = {
  classic: { borderColor: '#17202A', borderStyle: 'double', pattern: 'plain', textColor: '#17202A' },
  colorful: { borderColor: '#EF476F', borderStyle: 'solid', pattern: 'dots', textColor: '#17202A' },
  minimal: { borderColor: '#D0D5DD', borderStyle: 'solid', pattern: 'plain', textColor: '#17202A' },
  festival: { borderColor: '#FB8500', borderStyle: 'double', pattern: 'confetti', textColor: '#17202A' },
  pastel: { borderColor: '#A78BFA', borderStyle: 'polaroid', pattern: 'dots', textColor: '#3B0764' },
  neon: { borderColor: '#22D3EE', borderStyle: 'double', pattern: 'stripes', textColor: '#F8FAFC' },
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
  countdownSeconds: 3,
  roomCode: '',
  edits: {
    filter: 'normal',
    theme: 'classic',
    borderStyle: THEME_DEFAULTS.classic.borderStyle,
    borderColor: THEME_DEFAULTS.classic.borderColor,
    borderWidth: 'medium',
    roundedCorners: true,
    pattern: THEME_DEFAULTS.classic.pattern,
    frameOverlay: 'none',
    stickers: [],
    text: '',
    textColor: THEME_DEFAULTS.classic.textColor,
    fontStyle: 'modern',
    includeDate: false,
    dateText: today(),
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
  | { type: 'filter'; value: FilterId }
  | { type: 'theme'; value: ThemeId }
  | { type: 'borderStyle'; value: BorderStyle }
  | { type: 'borderColor'; value: string }
  | { type: 'borderWidth'; value: BorderWidth }
  | { type: 'roundedCorners'; value: boolean }
  | { type: 'pattern'; value: FramePattern }
  | { type: 'frameOverlay'; value: FrameOverlayId }
  | { type: 'addSticker'; stickerId: StickerId }
  | { type: 'updateSticker'; uid: string; patch: Partial<Omit<StickerPlacement, 'uid' | 'stickerId'>> }
  | { type: 'removeSticker'; uid: string }
  | { type: 'clearStickers' }
  | { type: 'text'; value: string }
  | { type: 'textColor'; value: string }
  | { type: 'fontStyle'; value: CaptionFontStyle }
  | { type: 'date'; value: boolean }
  | {
      type: 'applyPreset';
      patch: Partial<
        Pick<
          SessionState['edits'],
          | 'filter'
          | 'theme'
          | 'borderStyle'
          | 'borderColor'
          | 'borderWidth'
          | 'roundedCorners'
          | 'pattern'
          | 'frameOverlay'
          | 'textColor'
          | 'fontStyle'
        >
      >;
    }
  | { type: 'resetEdits' }
  | { type: 'format'; value: OutputFormat }
  | { type: 'error'; value: string | null }
  | { type: 'active'; slot: number | null }
  | { type: 'facing'; value: 'user' | 'environment' }
  | { type: 'finalize' }
  | { type: 'restart' };

const clamp = (val: number, min: number, max: number) => Math.min(max, Math.max(min, val));

export function reducer(s: SessionState, a: Action): SessionState {
  switch (a.type) {
    case 'mode': {
      const shotCount = a.mode === 'single' ? 1 : a.mode === 'ldr' ? 4 : 3;
      return {
        ...s,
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
      };
    }
    case 'count':
      return {
        ...s,
        shotCount: a.count,
        layout: a.count === 4 ? s.layout : 'strip',
        sessionId: newId('ses'),
        slots: Array(a.count).fill(null),
        partnerSlots: Array(a.count).fill(null),
        activeSlot: null,
        finalized: false,
      };
    case 'layout':
      return s.mode === 'strip' && s.shotCount === 4 ? { ...s, layout: a.value } : s;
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
    case 'theme': {
      const defaults = THEME_DEFAULTS[a.value];
      return {
        ...s,
        edits: {
          ...s.edits,
          theme: a.value,
          borderColor: defaults.borderColor,
          borderStyle: defaults.borderStyle,
          pattern: defaults.pattern,
          textColor: defaults.textColor,
        },
      };
    }
    case 'borderStyle':
      return { ...s, edits: { ...s.edits, borderStyle: a.value } };
    case 'borderColor':
      return { ...s, edits: { ...s.edits, borderColor: a.value } };
    case 'borderWidth':
      return { ...s, edits: { ...s.edits, borderWidth: a.value } };
    case 'roundedCorners':
      return { ...s, edits: { ...s.edits, roundedCorners: a.value } };
    case 'pattern':
      return { ...s, edits: { ...s.edits, pattern: a.value } };
    case 'frameOverlay':
      return { ...s, edits: { ...s.edits, frameOverlay: a.value } };
    case 'addSticker': {
      if (s.edits.stickers.length >= 16) return s;
      const offset = (s.edits.stickers.length % 5) * 0.06 - 0.12;
      const next: StickerPlacement = {
        uid: newId('stk'),
        stickerId: a.stickerId,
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
    case 'textColor':
      return { ...s, edits: { ...s.edits, textColor: a.value } };
    case 'fontStyle':
      return { ...s, edits: { ...s.edits, fontStyle: a.value } };
    case 'date':
      return { ...s, edits: { ...s.edits, includeDate: a.value } };
    case 'applyPreset':
      return {
        ...s,
        edits: {
          ...s.edits,
          ...a.patch,
        },
      };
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
      return { ...s, facing: a.value };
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
