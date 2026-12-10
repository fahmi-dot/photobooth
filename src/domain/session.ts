import type { SessionState, FilterId, ThemeId, OutputFormat, PhotoSlot, Screen } from './types';

export const today = (): string => {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
};

export const initialState = (): SessionState => ({
  screen: 'home',
  mode: 'single',
  shotCount: 1,
  slots: [null],
  activeSlot: null,
  facing: 'user',
  edits: {
    filter: 'normal',
    theme: 'classic',
    text: '',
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
  | { type: 'navigate'; screen: Screen }
  | { type: 'photo'; slot: number; photo: PhotoSlot }
  | { type: 'filter'; value: FilterId }
  | { type: 'theme'; value: ThemeId }
  | { type: 'text'; value: string }
  | { type: 'date'; value: boolean }
  | { type: 'format'; value: OutputFormat }
  | { type: 'error'; value: string | null }
  | { type: 'active'; slot: number | null }
  | { type: 'facing'; value: 'user' | 'environment' }
  | { type: 'finalize' }
  | { type: 'restart' };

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
    case 'theme':
      return { ...s, edits: { ...s.edits, theme: a.value } };
    case 'text':
      return {
        ...s,
        edits: {
          ...s.edits,
          text: Array.from(a.value).slice(0, 80).join(''),
        },
      };
    case 'date':
      return { ...s, edits: { ...s.edits, includeDate: a.value } };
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
