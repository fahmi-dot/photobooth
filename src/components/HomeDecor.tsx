/** Floating retro stickers in the empty side margins of Home (wide screens only, purely decorative). */
const INK = '#161614';

export type Kind = 'heart' | 'spark' | 'smiley' | 'daisy' | 'burst' | 'star' | 'asterisk' | 'squiggle';

function starPoints(n: number, inner: number) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n - Math.PI / 2;
    const r = i % 2 ? 44 * inner : 44;
    return `${50 + Math.cos(a) * r},${50 + Math.sin(a) * r}`;
  }).join(' ');
}

const PATHS: Record<Exclude<Kind, 'smiley' | 'daisy' | 'asterisk' | 'squiggle'>, string> = {
  heart: 'M50 88 C8 58 18 14 50 36 C82 14 92 58 50 88 Z',
  spark: 'M50 6 Q56 44 94 50 Q56 56 50 94 Q44 56 6 50 Q44 44 50 6 Z',
  burst: '',
  star: '',
};

function Body({ kind, color }: { kind: Kind; color: string }) {
  const stroke = { stroke: INK, strokeWidth: 4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };
  const shape = (fill: string, dx = 0, dy = 0) => {
    const t = `translate(${dx} ${dy})`;
    if (kind === 'burst') return <polygon points={starPoints(12, 0.66)} fill={fill} transform={t} {...stroke} />;
    if (kind === 'star') return <polygon points={starPoints(5, 0.5)} fill={fill} transform={t} {...stroke} />;
    if (kind === 'smiley') return <circle cx={50} cy={50} r={40} fill={fill} transform={t} {...stroke} />;
    if (kind === 'daisy')
      return (
        <g transform={t}>
          {Array.from({ length: 8 }, (_, i) => (
            <ellipse key={i} cx={50} cy={24} rx={12} ry={20} fill="#FFFFFF" transform={`rotate(${i * 45} 50 50)`} {...stroke} />
          ))}
          <circle cx={50} cy={50} r={17} fill={fill} {...stroke} />
        </g>
      );
    if (kind === 'asterisk')
      return (
        <g transform={t}>
          {[0, 60, 120].map((r) => (
            <line key={r} x1={50} y1={10} x2={50} y2={90} transform={`rotate(${r} 50 50)`} stroke={INK} strokeWidth={20} strokeLinecap="round" />
          ))}
          {[0, 60, 120].map((r) => (
            <line key={`c${r}`} x1={50} y1={10} x2={50} y2={90} transform={`rotate(${r} 50 50)`} stroke={fill} strokeWidth={12} strokeLinecap="round" />
          ))}
        </g>
      );
    if (kind === 'squiggle')
      return (
        <g transform={t}>
          <path d="M8 60 Q22 30 36 60 T64 60 T92 60" fill="none" stroke={INK} strokeWidth={16} strokeLinecap="round" />
          <path d="M8 60 Q22 30 36 60 T64 60 T92 60" fill="none" stroke={fill} strokeWidth={8} strokeLinecap="round" />
        </g>
      );
    return <path d={PATHS[kind]} fill={fill} transform={t} {...stroke} />;
  };
  const face = kind === 'smiley' || kind === 'daisy';
  const fr = kind === 'daisy' ? 0.42 : 1;
  return (
    <>
      {kind !== 'asterisk' && kind !== 'squiggle' && shape(INK, 5, 6)}
      {shape(color)}
      {face && (
        <g transform={`translate(50 50) scale(${fr}) translate(-50 -50)`}>
          <circle cx={36} cy={44} r={5} fill={INK} />
          <circle cx={64} cy={44} r={5} fill={INK} />
          <path d="M32 60 Q50 76 68 60" fill="none" stroke={INK} strokeWidth={5} strokeLinecap="round" />
        </g>
      )}
    </>
  );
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
