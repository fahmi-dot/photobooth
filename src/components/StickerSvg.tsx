import React from 'react';
import type { StickerId } from '../domain/types';

interface Props {
  id: StickerId;
  size?: number;
}

export const StickerSvg: React.FC<Props> = ({ id, size = 44 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="-50 -50 100 100"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {id === 'sparkle' && (
        <g stroke="#B45309" strokeWidth="3" strokeLinejoin="round">
          <path
            d="M-6 -38 Q-1 -9 28 -4 Q-1 1 -6 30 Q-11 1 -40 -4 Q-11 -9 -6 -38 Z"
            fill="#FACC15"
          />
          <path
            d="M26 -40 Q28 -26 42 -24 Q28 -22 26 -8 Q24 -22 10 -24 Q24 -26 26 -40 Z"
            fill="#FDE047"
          />
          <path
            d="M24 11 Q26 22 37 24 Q26 26 24 37 Q22 26 11 24 Q22 22 24 11 Z"
            fill="#FEF08A"
            stroke="none"
          />
        </g>
      )}

      {id === 'heart' && (
        <g>
          <path
            d="M0 34 C-44 6 -46 -32 -18 -32 C-6 -32 0 -20 0 -16 C0 -20 6 -32 18 -32 C46 -32 44 6 0 34 Z"
            fill="#F43F5E"
            stroke="#9F1239"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <ellipse cx="-18" cy="-14" rx="7" ry="11" transform="rotate(-28 -18 -14)" fill="rgba(255,255,255,0.45)" />
        </g>
      )}

      {id === 'crown' && (
        <g stroke="#92400E" strokeWidth="4" strokeLinejoin="round">
          <polygon points="-36,22 -40,-16 -18,4 0,-28 18,4 40,-16 36,22" fill="#FBBF24" />
          <rect x="-34" y="22" width="68" height="10" fill="#F59E0B" />
          <circle cx="-40" cy="-18" r="5.5" fill="#EF4444" />
          <circle cx="0" cy="-30" r="5.5" fill="#3B82F6" />
          <circle cx="40" cy="-18" r="5.5" fill="#10B981" />
        </g>
      )}

      {id === 'glasses' && (
        <g strokeLinecap="round">
          <rect x="-44" y="-14" width="38" height="26" rx="7" fill="#17202A" stroke="#FFFFFF" strokeWidth="3.5" />
          <rect x="6" y="-14" width="38" height="26" rx="7" fill="#17202A" stroke="#FFFFFF" strokeWidth="3.5" />
          <line x1="-6" y1="-4" x2="6" y2="-4" stroke="#17202A" strokeWidth="6" />
          <path d="M-36 -6 L-26 4 M14 -6 L24 4" stroke="rgba(255,255,255,0.65)" strokeWidth="3" />
        </g>
      )}

      {id === 'party' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <polygon points="0,-38 30,26 -30,26" fill="#8B5CF6" stroke="#4C1D95" strokeWidth="3.5" />
          <line x1="-14" y1="-6" x2="14" y2="-6" stroke="#FDE047" strokeWidth="5" />
          <line x1="-22" y1="12" x2="22" y2="12" stroke="#FDE047" strokeWidth="5" />
          <circle cx="0" cy="-38" r="9" fill="#EC4899" stroke="#831843" strokeWidth="3" />
        </g>
      )}

      {id === 'star' && (
        <g strokeLinejoin="round">
          <polygon
            points="0,-38 10,-14 36,-12 16,5 22,31 0,17 -22,31 -16,5 -36,-12 -10,-14"
            fill="#F59E0B"
            stroke="#78350F"
            strokeWidth="4"
          />
          <polygon
            points="0,-22 6,-8 21,-7 9,3 13,18 0,10 -13,18 -9,3 -21,-7 -6,-8"
            fill="#FDE047"
          />
        </g>
      )}

      {id === 'ribbon' && (
        <g fill="#EC4899" stroke="#831843" strokeWidth="3.5" strokeLinejoin="round">
          <path d="M0 0 C-36 -32 -44 18 0 6 Z" />
          <path d="M0 0 C36 -32 44 18 0 6 Z" />
          <polygon points="-4,6 -22,34 -8,28 0,8 8,28 22,34 4,6" />
          <circle cx="0" cy="3" r="8" fill="#F472B6" />
        </g>
      )}

      {id === 'flower' && (
        <g>
          {[0, 60, 120, 180, 240, 300].map((deg) => (
            <circle
              key={deg}
              cx={Math.cos((deg * Math.PI) / 180) * 20}
              cy={Math.sin((deg * Math.PI) / 180) * 20}
              r="14"
              fill="#FB7185"
              stroke="#9F1239"
              strokeWidth="3"
            />
          ))}
          <circle cx="0" cy="0" r="14" fill="#FACC15" stroke="#B45309" strokeWidth="3" />
        </g>
      )}

      {id === 'cekrek' && (
        <g>
          <rect x="-46" y="-24" width="92" height="42" rx="16" fill="#6D28D9" stroke="#FFFFFF" strokeWidth="4" />
          <polygon points="-16,18 -26,32 -4,18" fill="#6D28D9" stroke="#FFFFFF" strokeWidth="3" strokeLinejoin="round" />
          <rect x="-24" y="13" width="24" height="7" fill="#6D28D9" />
          <text
            x="0"
            y="-1"
            textAnchor="middle"
            dominantBaseline="central"
            fill="#FFFFFF"
            fontSize="18"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            CEKREK!
          </text>
        </g>
      )}
    </svg>
  );
};
