export type Screen = 'home' | 'capture' | 'preview' | 'result';
export type CaptureMode = 'single' | 'strip';
export type ShotCount = 1 | 3 | 4;
export type Facing = 'user' | 'environment';
export type FilterId =
  | 'normal'
  | 'bw'
  | 'sepia'
  | 'vintage'
  | 'bright'
  | 'warm'
  | 'cool'
  | 'dramatic';
export type ThemeId = 'classic' | 'colorful' | 'minimal' | 'festival' | 'pastel' | 'neon';
export type BorderStyle = 'solid' | 'double' | 'dashed' | 'polaroid' | 'none';
export type BorderWidth = 'thin' | 'medium' | 'thick';
export type FramePattern = 'plain' | 'dots' | 'confetti' | 'stripes';
export type OutputFormat = 'png' | 'jpeg';

export type StickerId =
  | 'sparkle'
  | 'heart'
  | 'crown'
  | 'glasses'
  | 'party'
  | 'star'
  | 'ribbon'
  | 'flower'
  | 'cekrek';

export type StickerPlacement = {
  uid: string;
  stickerId: StickerId;
  x: number;
  y: number;
  scale: number;
  rotation: number;
};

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
  borderStyle: BorderStyle;
  borderColor: string;
  borderWidth: BorderWidth;
  roundedCorners: boolean;
  pattern: FramePattern;
  stickers: StickerPlacement[];
  text: string;
  textColor: string;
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
  countdownSeconds: 3 | 5;
  edits: EditState;
  outputFormat: OutputFormat;
  finalized: boolean;
  error: string | null;
};
