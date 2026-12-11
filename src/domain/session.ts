import type {
  BorderStyle,
  BorderWidth,
  FilterId,
  FramePattern,
  OutputFormat,
  PhotoSlot,
  Screen,
  SessionState,
  StickerId,
  StickerPlacement,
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

export const initialState = (): SessionState => ({
  screen: 'home',
  mode: 'single',
  shotCount: 1,
  slots: [null],
  activeSlot: null,
  facing: 'user',
  countdownSeconds: 3,
  edits: {
    filter: 'normal',
    theme: 'classic',
    borderStyle: THEME_DEFAULTS.classic.borderStyle,
    borderColor: THEME_DEFAULTS.classic.borderColor,
    borderWidth: 'medium',
    roundedCorners: true,
    pattern: THEME_DEFAULTS.classic.pattern,
    stickers: [],
    text: '',
    textColor: THEME_DEFAULTS.classic.textColor,
    includeDate: false,
    dateText: today(),
  },
  outputFormat: 'png',
  finalized: false,
  error: null,
});

export type Action =
  | { type: 'mode'; mode: 'single' | 'strip' }
  | { type: 'count'; count: 3 | 4 }
  | { type: 'countdown'; seconds: 3 | 5 }
  | { type: 'navigate'; screen: Screen }
  | { type: 'photo'; slot: number; photo: PhotoSlot }
  | { type: 'filter'; value: FilterId }
  | { type: 'theme'; value: ThemeId }
  | { type: 'borderStyle'; value: BorderStyle }
  | { type: 'borderColor'; value: string }
  | { type: 'borderWidth'; value: BorderWidth }
  | { type: 'roundedCorners'; value: boolean }
  | { type: 'pattern'; value: FramePattern }
  | { type: 'addSticker'; stickerId: StickerId }
  | { type: 'updateSticker'; uid: string; patch: Partial<Omit<StickerPlacement, 'uid' | 'stickerId'>> }
  | { type: 'removeSticker'; uid: string }
  | { type: 'clearStickers' }
  | { type: 'text'; value: string }
  | { type: 'textColor'; value: string }
  | { type: 'date'; value: boolean }
  | {
      type: 'applyPreset';
      patch: Partial<
        Pick<
          SessionState['edits'],
          'filter' | 'theme' | 'borderStyle' | 'borderColor' | 'borderWidth' | 'roundedCorners' | 'pattern' | 'textColor'
        >
      >;
    }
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
      const shotCount = a.mode === 'single' ? 1 : 3;
      return {
        ...s,
        mode: a.mode,
        shotCount,
        slots: Array(shotCount).fill(null),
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
        slots: Array(a.count).fill(null),
        activeSlot: null,
        finalized: false,
      };
    case 'countdown':
      return { ...s, countdownSeconds: a.seconds };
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
    case 'addSticker': {
      if (s.edits.stickers.length >= 16) return s;
      const offset = (s.edits.stickers.length % 5) * 0.06 - 0.12;
      const next: StickerPlacement = {
        uid: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `stk-${Date.now()}-${Math.random()}`,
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

export const complete = (s: SessionState): boolean => s.slots.every(Boolean);

export const validRoute = (screen: Screen, s: SessionState, allowCaptureStart = false): boolean => {
  if (screen === 'home') return true;
  if (screen === 'capture') {
    return allowCaptureStart || s.screen === 'capture' || s.screen === 'preview';
  }
  if (screen === 'preview') return complete(s);
  if (screen === 'result') return complete(s) && s.finalized;
  return false;
};
