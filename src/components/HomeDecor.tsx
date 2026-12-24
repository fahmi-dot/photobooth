/** Floating retro stickers in the empty side margins of Home (wide screens only, purely decorative). */
import { decorMarkup, type Kind } from '../domain/decorArt';
import { stickerDefaultColor, stickerUrl } from '../domain/stickers';
import type { StickerColor, StickerId } from '../domain/types';

export type { Kind };

function Body({ kind, color }: { kind: Kind; color: string }) {
  return <g dangerouslySetInnerHTML={{ __html: decorMarkup(kind, color) }} />;
}

// a mix of every sticker kind the studio offers: illustrations, hand-drawn doodles, doodles on torn paper
const ITEMS: Array<{ id: StickerId; color?: StickerColor; side: 'l' | 'r'; x: number; y: number; size: number; rot: number; delay: number }> = [
  { id: 'retro-daisy', side: 'l', x: 13, y: 9, size: 54, rot: 0, delay: 2.6 },
  { id: 'retro-heart', side: 'l', x: 4, y: 15, size: 64, rot: -14, delay: 0 },
  { id: 'torn-star', side: 'l', x: 12, y: 27, size: 62, rot: -8, delay: 1.2 },
  { id: 'sparkle', color: 'lime', side: 'l', x: 4, y: 39, size: 56, rot: 0, delay: 2.2 },
  { id: 'retro-smiley', side: 'l', x: 11, y: 50, size: 64, rot: 8, delay: 0.6 },
  { id: 'torn-heart', side: 'l', x: 3, y: 62, size: 66, rot: 6, delay: 1.8 },
  { id: 'retro-rainbow', side: 'l', x: 11, y: 73, size: 70, rot: -10, delay: 2 },
  { id: 'arrow', side: 'l', x: 4, y: 85, size: 56, rot: 12, delay: 1.6 },
  { id: 'retro-burst', side: 'r', x: 5, y: 10, size: 70, rot: 10, delay: 0.4 },
  { id: 'circle', color: 'lime', side: 'r', x: 13, y: 20, size: 52, rot: 0, delay: 2.8 },
  { id: 'torn-camera', side: 'r', x: 5, y: 30, size: 66, rot: 8, delay: 1 },
  { id: 'retro-cherry', side: 'r', x: 13, y: 42, size: 58, rot: -6, delay: 2.4 },
  { id: 'star', side: 'r', x: 5, y: 54, size: 54, rot: -12, delay: 0.2 },
  { id: 'retro-moon', side: 'r', x: 12, y: 64, size: 58, rot: 14, delay: 1.4 },
  { id: 'torn-smile', side: 'r', x: 4, y: 76, size: 64, rot: -6, delay: 3 },
  { id: 'retro-tulip', side: 'r', x: 12, y: 87, size: 54, rot: 0, delay: 0.8 },
];

export function HomeDecor() {
  return (
    <div className="home-decor" aria-hidden="true">
      {ITEMS.map((it) => (
        <span
          key={it.id}
          className="decor-item"
          style={{
            [it.side === 'l' ? 'left' : 'right']: `${it.x}vw`,
            top: `${it.y}vh`,
            width: it.size,
            height: it.size,
            animationDelay: `${it.delay}s`,
            ['--rot' as string]: `${it.rot}deg`,
          }}
        >
          <img src={stickerUrl(it.id, it.color ?? stickerDefaultColor(it.id))} alt="" width="100%" height="100%" draggable={false} />
        </span>
      ))}
    </div>
  );
}

/** One sticker shape as an inline icon. */
export function DecorShape({ kind, color, size = 34 }: { kind: Kind; color: string; size?: number }) {
  return (
    <svg viewBox="-4 -4 112 112" width={size} height={size} aria-hidden="true" focusable="false">
      <Body kind={kind} color={color} />
    </svg>
  );
}
