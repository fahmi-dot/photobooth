/** The retro Home illustrations as SVG markup (viewBox -4 -4 112 112), shared by Home and the sticker set. */
const INK = '#161614';

export type Kind = 'heart' | 'spark' | 'smiley' | 'daisy' | 'burst' | 'star' | 'asterisk' | 'squiggle';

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

function shape(kind: Kind, fill: string, dx = 0, dy = 0): string {
  const t = `transform="translate(${dx} ${dy})"`;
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
