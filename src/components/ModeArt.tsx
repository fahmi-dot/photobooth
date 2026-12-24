/** Illustrations for the Home mode cards, drawn in the app's ink / paper / lime palette. */
const INK = '#161614';
const PAPER = '#F5F1E8';
const LIME = '#A3E635';
const SOFT = '#DDEFB8';
const BLUSH = '#F4B8C4';

const svgProps = { viewBox: '0 0 200 150', 'aria-hidden': true, focusable: false } as const;

/** A tiny smiling person inside a photo frame of size w x h at (x, y). */
function Person({ x, y, w, h, wink = false, tone = '#E8C9A8' }: { x: number; y: number; w: number; h: number; wink?: boolean; tone?: string }) {
  const cx = x + w / 2;
  const r = Math.min(w, h) * 0.2;
  const hy = y + h * 0.42;
  return (
    <g>
      <path d={`M${x + w * 0.16} ${y + h} Q${cx} ${y + h * 0.58} ${x + w * 0.84} ${y + h} Z`} fill={INK} />
      <circle cx={cx} cy={hy} r={r} fill={tone} stroke={INK} strokeWidth={2} />
      {wink ? (
        <path d={`M${cx - r * 0.55} ${hy - r * 0.1} l${r * 0.3} 0`} stroke={INK} strokeWidth={2} strokeLinecap="round" />
      ) : (
        <circle cx={cx - r * 0.4} cy={hy - r * 0.1} r={1.6} fill={INK} />
      )}
      <circle cx={cx + r * 0.4} cy={hy - r * 0.1} r={1.6} fill={INK} />
      <path d={`M${cx - r * 0.4} ${hy + r * 0.3} Q${cx} ${hy + r * 0.75} ${cx + r * 0.4} ${hy + r * 0.3}`} fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
    </g>
  );
}

function Spark({ x, y, s = 8, color = LIME }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      d={`M${x} ${y - s} Q${x + s * 0.15} ${y - s * 0.15} ${x + s} ${y} Q${x + s * 0.15} ${y + s * 0.15} ${x} ${y + s} Q${x - s * 0.15} ${y + s * 0.15} ${x - s} ${y} Q${x - s * 0.15} ${y - s * 0.15} ${x} ${y - s} Z`}
      fill={color}
      stroke={INK}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  );
}

function Heart({ x, y, s = 9, color = BLUSH }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      d={`M${x} ${y + s * 0.85} C${x - s * 1.25} ${y - s * 0.05} ${x - s * 0.6} ${y - s * 1.05} ${x} ${y - s * 0.4} C${x + s * 0.6} ${y - s * 1.05} ${x + s * 1.25} ${y - s * 0.05} ${x} ${y + s * 0.85} Z`}
      fill={color}
      stroke={INK}
      strokeWidth={1.8}
      strokeLinejoin="round"
    />
  );
}

export function SingleArt() {
  return (
    <svg {...svgProps}>
      <g transform="rotate(-6 100 78)">
        <rect x={58} y={22} width={84} height={104} rx={4} fill={PAPER} stroke={INK} strokeWidth={3} />
        <rect x={66} y={30} width={68} height={68} rx={2} fill={SOFT} stroke={INK} strokeWidth={2} />
        <Person x={66} y={30} w={68} h={68} />
        <path d="M74 112 h40" stroke={INK} strokeWidth={2} strokeLinecap="round" opacity={0.5} />
      </g>
      <rect x={86} y={14} width={30} height={12} rx={2} fill={LIME} stroke={INK} strokeWidth={2} transform="rotate(4 100 20)" opacity={0.95} />
      <Spark x={40} y={44} s={9} />
      <Spark x={158} y={104} s={7} />
      <Heart x={160} y={44} s={8} />
    </svg>
  );
}

export function StripArt() {
  const frames = [0, 1, 2];
  return (
    <svg {...svgProps}>
      <g transform="rotate(7 100 75)">
        <rect x={74} y={4} width={52} height={142} rx={3} fill={INK} />
        {frames.map((i) => (
          <g key={i}>
            <rect x={80} y={11 + i * 41} width={40} height={35} rx={2} fill={i === 1 ? SOFT : PAPER} />
            <Person x={80} y={11 + i * 41} w={40} h={35} wink={i === 1} tone={i === 2 ? '#D9B08C' : '#E8C9A8'} />
          </g>
        ))}
      </g>
      <g transform="rotate(-9 52 80)" opacity={0.9}>
        <rect x={32} y={40} width={40} height={84} rx={3} fill={PAPER} stroke={INK} strokeWidth={2.5} />
        <rect x={37} y={46} width={30} height={22} fill={SOFT} stroke={INK} strokeWidth={1.5} />
        <rect x={37} y={72} width={30} height={22} fill={SOFT} stroke={INK} strokeWidth={1.5} />
        <rect x={37} y={98} width={30} height={20} fill={SOFT} stroke={INK} strokeWidth={1.5} />
      </g>
      <Spark x={160} y={36} s={9} />
      <Heart x={152} y={110} s={8} />
      <Spark x={30} y={26} s={6} color={BLUSH} />
    </svg>
  );
}

export function LdrArt() {
  return (
    <svg {...svgProps}>
      <path d="M58 70 Q100 24 142 70" fill="none" stroke={INK} strokeWidth={2.5} strokeDasharray="5 6" strokeLinecap="round" />
      <g transform="rotate(-8 40 86)">
        <rect x={14} y={48} width={54} height={80} rx={9} fill={PAPER} stroke={INK} strokeWidth={3} />
        <rect x={20} y={58} width={42} height={56} rx={3} fill={SOFT} stroke={INK} strokeWidth={2} />
        <Person x={20} y={58} w={42} h={56} />
        <circle cx={41} cy={121} r={2.5} fill={INK} />
      </g>
      <g transform="rotate(8 160 86)">
        <rect x={132} y={48} width={54} height={80} rx={9} fill={PAPER} stroke={INK} strokeWidth={3} />
        <rect x={138} y={58} width={42} height={56} rx={3} fill="#F9E0E6" stroke={INK} strokeWidth={2} />
        <Person x={138} y={58} w={42} h={56} wink tone="#D9B08C" />
        <circle cx={159} cy={121} r={2.5} fill={INK} />
      </g>
      <Heart x={100} y={40} s={13} color={LIME} />
      <Spark x={100} y={104} s={7} color={BLUSH} />
      <circle cx={100} cy={128} r={3} fill={INK} />
      <circle cx={88} cy={128} r={2} fill={INK} opacity={0.5} />
      <circle cx={112} cy={128} r={2} fill={INK} opacity={0.5} />
    </svg>
  );
}
