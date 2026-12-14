export type Screen = 'home' | 'capture' | 'ldr' | 'preview' | 'result' | 'gallery';
export type CaptureMode = 'single' | 'strip' | 'ldr';
export type ShotCount = 1 | 2 | 3 | 4;
export type StripLayout = 'strip' | 'grid';
export type Facing = 'user' | 'environment';
export type FilterId =
  | 'normal'
  | 'bw'
  | 'sepia'
  | 'vintage'
  | 'bright'
  | 'warm'
  | 'cool'
  | 'dramatic'
  | 'dreamy'
  | 'film'
  | 'golden'
  | 'cyber';
export type ThemeId = 'classic' | 'colorful' | 'minimal' | 'festival' | 'pastel' | 'neon';
export type BorderStyle = 'solid' | 'double' | 'dashed' | 'polaroid' | 'none';
export type BorderWidth = 'thin' | 'medium' | 'thick';
export type FramePattern = 'plain' | 'dots' | 'confetti' | 'stripes' | 'hearts' | 'stars' | 'checker';
export type FrameOverlayId =
  | 'none'
  | 'filmstrip'
  | 'tape'
  | 'stamp'
  | 'magazine'
  | 'viewfinder'
  | 'floral'
  | 'kawaii'
  | 'arcade'
  | 'collage';
export type CaptionFontStyle = 'modern' | 'serif' | 'mono';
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
  frameOverlay: FrameOverlayId;
  stickers: StickerPlacement[];
  text: string;
  textColor: string;
  fontStyle: CaptionFontStyle;
  includeDate: boolean;
  dateText: string;
};

export type SessionState = {
  screen: Screen;
  mode: CaptureMode;
  shotCount: ShotCount;
  layout: StripLayout;
  sessionId: string;
  slots: Array<PhotoSlot | null>;
  partnerSlots: Array<PhotoSlot | null>;
  activeSlot: number | null;
  facing: Facing;
  countdownSeconds: 3 | 5;
  roomCode: string;
  edits: EditState;
  outputFormat: OutputFormat;
  finalized: boolean;
  error: string | null;
};
