/** The retro Home illustrations as SVG markup (viewBox -4 -4 112 112), shared by Home and the sticker set. */
const INK = '#161614';

export type Kind =
  | 'heart'
  | 'spark'
  | 'smiley'
  | 'daisy'
  | 'burst'
  | 'star'
  | 'asterisk'
  | 'squiggle'
  | 'moon'
  | 'cloud'
  | 'bolt'
  | 'rainbow'
  | 'cherry'
  | 'mushroom'
  | 'planet'
  | 'tulip';

function starPoints(n: number, inner: number) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (i * Math.PI) / n - Math.PI / 2;
    const r = i % 2 ? 44 * inner : 44;
    return `${+(50 + Math.cos(a) * r).toFixed(2)},${+(50 + Math.sin(a) * r).toFixed(2)}`;
  }).join(' ');
}

const PATHS: Partial<Record<Kind, string>> = {
  heart: 'M50 88 C8 58 18 14 50 36 C82 14 92 58 50 88 Z',
  spark: 'M50 6 Q56 44 94 50 Q56 56 50 94 Q44 56 6 50 Q44 44 50 6 Z',
};

const STROKE = `stroke="${INK}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"`;

const band = (R: number, r: number, fill: string) =>
  `<path d="M${50 - R} 74 A${R} ${R} 0 0 1 ${50 + R} 74 L${50 + r} 74 A${r} ${r} 0 0 0 ${50 - r} 74 Z" fill="${fill}" ${STROKE}/>`;
const thick = (d: string, color: string) =>
  `<path d="${d}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round"/>`;

/** Several-colored illustrations: m is the main color, c() a fixed part color (all ink in the shadow pass). */
const MULTI: Partial<Record<Kind, (m: string, c: (x: string) => string) => string>> = {
  moon: (m) => `<path d="M60 8 A42 42 0 1 0 92 68 A34 34 0 1 1 60 8 Z" fill="${m}" ${STROKE}/>`,
  cloud: (m) => `<path d="M26 76 C8 76 6 52 24 48 C22 28 46 22 54 36 C60 20 86 24 82 46 C98 48 96 76 78 76 Z" fill="${m}" ${STROKE}/>`,
  bolt: (m) => `<path d="M58 6 L20 56 L46 56 L36 94 L82 40 L56 40 Z" fill="${m}" ${STROKE}/>`,
  rainbow: (m, c) => band(46, 35, m) + band(35, 24, c('#FDE047')) + band(24, 13, c('#60A5FA')),
  cherry: (m, c) =>
    `<path d="M34 60 Q40 32 62 14 M66 56 Q62 34 62 14" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M62 14 Q80 6 88 20 Q72 28 62 14 Z" fill="${c('#A3E635')}" ${STROKE}/>` +
    `<circle cx="32" cy="72" r="16" fill="${m}" ${STROKE}/><circle cx="68" cy="68" r="16" fill="${m}" ${STROKE}/>`,
  mushroom: (m, c) =>
    `<rect x="36" y="52" width="28" height="38" rx="10" fill="${c('#FFF7E6')}" ${STROKE}/>` +
    `<path d="M8 58 C8 14 92 14 92 58 Z" fill="${m}" ${STROKE}/>` +
    `<circle cx="30" cy="42" r="7" fill="${c('#FFFFFF')}"/><circle cx="54" cy="30" r="8" fill="${c('#FFFFFF')}"/><circle cx="74" cy="46" r="6" fill="${c('#FFFFFF')}"/>`,
  planet: (m, c) =>
    `<circle cx="50" cy="50" r="28" fill="${m}" ${STROKE}/>` +
    `<g transform="rotate(-18 50 50)">${thick('M8 52 C8 66 92 66 92 52', c('#FDE047'))}</g>`,
  tulip: (m, c) =>
    thick('M50 58 L50 92', c('#65A30D')) +
    `<path d="M50 92 C30 88 24 74 26 66 C40 68 48 78 50 92 Z" fill="${c('#A3E635')}" ${STROKE}/>` +
    `<path d="M28 22 L39 36 L50 18 L61 36 L72 22 C76 50 66 62 50 62 C34 62 24 50 28 22 Z" fill="${m}" ${STROKE}/>`,
};

function shape(kind: Kind, fill: string, dx = 0, dy = 0): string {
  const t = `transform="translate(${dx} ${dy})"`;
  const multi = MULTI[kind];
  if (multi) return `<g ${t}>${multi(fill, (x) => (fill === INK ? INK : x))}</g>`;
  if (kind === 'burst') return `<polygon points="${starPoints(12, 0.66)}" fill="${fill}" ${t} ${STROKE}/>`;
  if (kind === 'star') return `<polygon points="${starPoints(5, 0.5)}" fill="${fill}" ${t} ${STROKE}/>`;
  if (kind === 'smiley') return `<circle cx="50" cy="50" r="40" fill="${fill}" ${t} ${STROKE}/>`;
  if (kind === 'daisy')
    return (
      `<g ${t}>` +
      Array.from({ length: 8 }, (_, i) => `<ellipse cx="50" cy="24" rx="12" ry="20" fill="#FFFFFF" transform="rotate(${i * 45} 50 50)" ${STROKE}/>`).join('') +
      `<circle cx="50" cy="50" r="17" fill="${fill}" ${STROKE}/></g>`
    );
  if (kind === 'asterisk') {
    const line = (r: number, stroke: string, w: number) =>
      `<line x1="50" y1="10" x2="50" y2="90" transform="rotate(${r} 50 50)" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round"/>`;
    return `<g ${t}>${[0, 60, 120].map((r) => line(r, INK, 20)).join('')}${[0, 60, 120].map((r) => line(r, fill, 12)).join('')}</g>`;
  }
  if (kind === 'squiggle') {
    const d = 'M8 60 Q22 30 36 60 T64 60 T92 60';
    return `<g ${t}><path d="${d}" fill="none" stroke="${INK}" stroke-width="16" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${fill}" stroke-width="8" stroke-linecap="round"/></g>`;
  }
  return `<path d="${PATHS[kind]}" fill="${fill}" ${t} ${STROKE}/>`;
}

export function decorMarkup(kind: Kind, color: string): string {
  const face = kind === 'smiley' || kind === 'daisy';
  const fr = kind === 'daisy' ? 0.42 : 1;
  return (
    (kind !== 'asterisk' && kind !== 'squiggle' ? shape(kind, INK, 5, 6) : '') +
    shape(kind, color) +
    (face
      ? `<g transform="translate(50 50) scale(${fr}) translate(-50 -50)">` +
        `<circle cx="36" cy="44" r="5" fill="${INK}"/><circle cx="64" cy="44" r="5" fill="${INK}"/>` +
        `<path d="M32 60 Q50 76 68 60" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/></g>`
      : '')
  );
}
