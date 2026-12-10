export type Screen = 'home' | 'capture' | 'preview' | 'result';
export type CaptureMode = 'single' | 'strip';
export type ShotCount = 1 | 3 | 4;
export type Facing = 'user' | 'environment';
export type FilterId = 'normal' | 'bw' | 'sepia' | 'vintage' | 'bright';
export type ThemeId = 'classic' | 'colorful' | 'minimal' | 'festival';
export type OutputFormat = 'png' | 'jpeg';

export type PhotoSlot = {
  id: string;
  blob: Blob;
  capturedAt: number;
  width: number;
  height: number;
};

export type EditState = {
  filter: FilterId;
  theme: ThemeId;
  text: string;
  includeDate: boolean;
  dateText: string;
};

export type SessionState = {
  screen: Screen;
  mode: CaptureMode;
  shotCount: ShotCount;
  slots: Array<PhotoSlot | null>;
  activeSlot: number | null;
  facing: Facing;
  edits: EditState;
  outputFormat: OutputFormat;
  finalized: boolean;
  error: string | null;
};
