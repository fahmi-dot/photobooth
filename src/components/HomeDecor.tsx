/** Floating retro stickers in the empty side margins of Home (wide screens only, purely decorative). */
import { decorMarkup, type Kind } from '../domain/decorArt';

export type { Kind };

function Body({ kind, color }: { kind: Kind; color: string }) {
  return <g dangerouslySetInnerHTML={{ __html: decorMarkup(kind, color) }} />;
}

const ITEMS: Array<{ kind: Kind; color: string; side: 'l' | 'r'; x: number; y: number; size: number; rot: number; delay: number }> = [
  { kind: 'heart', color: '#F472B6', side: 'l', x: 5, y: 18, size: 64, rot: -14, delay: 0 },
  { kind: 'spark', color: '#A3E635', side: 'l', x: 12, y: 34, size: 46, rot: 0, delay: 1.2 },
  { kind: 'smiley', color: '#FDE047', side: 'l', x: 4, y: 52, size: 70, rot: 8, delay: 0.6 },
  { kind: 'squiggle', color: '#60A5FA', side: 'l', x: 11, y: 70, size: 72, rot: -18, delay: 2 },
  { kind: 'star', color: '#FB923C', side: 'l', x: 5, y: 84, size: 50, rot: 12, delay: 1.6 },
  { kind: 'daisy', color: '#FDE047', side: 'l', x: 13, y: 9, size: 52, rot: 0, delay: 2.6 },
  { kind: 'burst', color: '#FDE047', side: 'r', x: 6, y: 14, size: 72, rot: 10, delay: 0.4 },
  { kind: 'heart', color: '#A3E635', side: 'r', x: 13, y: 30, size: 44, rot: 16, delay: 1.8 },
  { kind: 'daisy', color: '#F9A8D4', side: 'r', x: 5, y: 46, size: 66, rot: 0, delay: 1 },
  { kind: 'asterisk', color: '#A78BFA', side: 'r', x: 12, y: 63, size: 54, rot: 0, delay: 2.4 },
  { kind: 'spark', color: '#F472B6', side: 'r', x: 6, y: 78, size: 52, rot: 0, delay: 0.2 },
  { kind: 'smiley', color: '#7DD3FC', side: 'r', x: 13, y: 90, size: 46, rot: -10, delay: 3 },
];

export function HomeDecor() {
  return (
    <div className="home-decor" aria-hidden="true">
      {ITEMS.map((it, i) => (
        <span
          key={i}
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
          <svg viewBox="-4 -4 112 112" width="100%" height="100%">
            <Body kind={it.kind} color={it.color} />
          </svg>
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
