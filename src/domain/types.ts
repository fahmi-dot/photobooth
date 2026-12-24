import type { FramePos, Hole } from './frames';

export type Screen = 'home' | 'capture' | 'ldr' | 'preview' | 'result' | 'gallery';
export type CaptureMode = 'single' | 'strip' | 'ldr';
export type ShotCount = 1 | 2 | 3 | 4;
export type StripLayout = 'strip' | 'grid';
export type Facing = 'user' | 'environment';
export type FilterId = 'normal' | 'warm' | 'cool' | 'bw' | 'film' | 'flash';
/** id from the style registry (src/domain/styles.ts) or `solid:#RRGGBB` */
export type ThemeId = string;
export type CaptionFontStyle = 'hand' | 'bold' | 'type';
export type OutputFormat = 'png' | 'jpeg';

export type DoodleId =
  | 'circle'
  | 'arrow'
  | 'star'
  | 'heart'
  | 'sparkle'
  | 'underline'
  | 'burst'
  | 'smile'
  | 'crown'
  | 'bolt'
  | 'flower'
  | 'cloud'
  | 'swirl'
  | 'exclaim'
  | 'corners'
  | 'zigzag'
  | 'eyes'
  | 'camera';

export type StickerId =
  | DoodleId
  /** a doodle drawn on a torn paper scrap */
  | `torn-${DoodleId}`
  | 'paper-heart'
  | 'paper-star'
  | 'paper-note'
  | 'paper-kraft'
  | 'paper-news'
  | 'paper-grid'
  | 'paper-sticky'
  | 'retro-heart'
  | 'retro-spark'
  | 'retro-smiley'
  | 'retro-daisy'
  | 'retro-burst'
  | 'retro-star'
  | 'retro-asterisk'
  | 'retro-squiggle';

export type StickerColor = 'black' | 'white' | 'lime';

export type StickerPlacement = {
  uid: string;
  /** drawing = made on the Coret board; its image is in src */
  stickerId: StickerId | 'drawing';
  src?: string;
  color: StickerColor;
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

export type LdrSeam = 'cut' | 'stitch' | 'tape';

export type EditState = {
  filter: FilterId;
  theme: ThemeId;
  stickers: StickerPlacement[];
  text: string;
  fontStyle: CaptionFontStyle;
  includeDate: boolean;
  dateText: string;
  /** operator-uploaded PNG frame; replaces the built-in theme when set */
  frame: CustomFrame | null;
  /** one entry per frame hole */
  framePos: FramePos[];
  /** LDR rows: how the two photos are joined at the middle (cut: just edge to edge) */
  ldrSeam?: LdrSeam;
};

export type CustomFrame = {
  id: string;
  name: string;
  blob: Blob;
  width: number;
  height: number;
  holes: Hole[];
  createdAt: number;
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
  /** flip preview and saved photo horizontally */
  mirror: boolean;
  countdownSeconds: 3 | 5;
  roomCode: string;
  edits: EditState;
  outputFormat: OutputFormat;
  finalized: boolean;
  error: string | null;
};
