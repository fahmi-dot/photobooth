import React from 'react';
import type { FrameOverlayId } from '../domain/types';

interface Props {
  id: FrameOverlayId;
}

export const FrameOverlayPreview: React.FC<Props> = ({ id }) => {
  return (
    <svg
      width="56"
      height="42"
      viewBox="0 0 56 42"
      aria-hidden="true"
      style={{ display: 'block', overflow: 'visible' }}
    >
      {/* Mini sample photo card */}
      <defs>
        <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDD6FE" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="48" height="34" rx="4" fill={`url(#bg-${id})`} stroke="#CBD5E1" strokeWidth="1" />
      <circle cx="28" cy="18" r="5" fill="rgba(255,255,255,0.65)" />
      <path d="M16 34 C18 26, 38 26, 40 34 Z" fill="rgba(255,255,255,0.55)" />

      {id === 'filmstrip' && (
        <g>
          <rect x="4" y="4" width="7" height="34" rx="1" fill="#0F172A" />
          <rect x="45" y="4" width="7" height="34" rx="1" fill="#0F172A" />
          {[7, 15, 23, 31].map((py) => (
            <React.Fragment key={py}>
              <rect x="5.8" y={py} width="3.4" height="4.5" rx="0.8" fill="#F8FAFC" />
              <rect x="46.8" y={py} width="3.4" height="4.5" rx="0.8" fill="#F8FAFC" />
            </React.Fragment>
          ))}
        </g>
      )}

      {id === 'tape' && (
        <g>
          <rect x="0" y="3" width="16" height="6" rx="1" transform="rotate(-28 8 6)" fill="#FDE047" opacity="0.92" />
          <rect x="40" y="3" width="16" height="6" rx="1" transform="rotate(28 48 6)" fill="#F472B6" opacity="0.9" />
          <rect x="39" y="33" width="15" height="6" rx="1" transform="rotate(-26 46 36)" fill="#67E8F9" opacity="0.9" />
        </g>
      )}

      {id === 'stamp' && (
        <g>
          <rect
            x="5.5"
            y="5.5"
            width="45"
            height="31"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="2.5"
            strokeDasharray="2.5 2"
          />
          <circle cx="43" cy="30" r="6" fill="none" stroke="#BE123C" strokeWidth="1.5" />
          <circle cx="43" cy="30" r="3.8" fill="none" stroke="#BE123C" strokeWidth="1" />
        </g>
      )}

      {id === 'magazine' && (
        <g>
          <rect x="4" y="4" width="48" height="11" rx="3" fill="rgba(15,23,42,0.55)" />
          <text x="28" y="12" textAnchor="middle" fill="#FFFFFF" fontSize="6.5" fontWeight="900" fontFamily="Georgia, serif">
            STUDIO
          </text>
          <rect x="7" y="30" width="17" height="5" rx="1.5" fill="#EF476F" />
          <rect x="39" y="29" width="10" height="6" fill="#FFFFFF" />
          <path d="M41 30.5 V33.5 M43 30.5 V33.5 M45 30.5 V33.5 M47 30.5 V33.5" stroke="#0F172A" strokeWidth="0.9" />
        </g>
      )}

      {id === 'viewfinder' && (
        <g stroke="#FFFFFF" strokeWidth="1.5" fill="none">
          <path d="M8 12 V8 H12 M44 8 H48 V12 M8 30 V34 H12 M44 34 H48 V30" />
          <circle cx="13" cy="12" r="2" fill="#EF4444" stroke="none" />
          <path d="M25 21 H31 M28 18 V24" strokeOpacity="0.8" />
        </g>
      )}

      {id === 'floral' && (
        <g>
          <circle cx="46" cy="10" r="4" fill="#FDA4AF" />
          <circle cx="46" cy="10" r="1.6" fill="#FACC15" />
          <circle cx="40" cy="7" r="3" fill="#FDE047" />
          <circle cx="10" cy="33" r="4" fill="#F9A8D4" />
          <circle cx="10" cy="33" r="1.6" fill="#FACC15" />
          <circle cx="16" cy="35" r="3" fill="#93C5FD" />
        </g>
      )}

      {id === 'kawaii' && (
        <g>
          <path d="M11 9 C6 5, 5 13, 11 10 C17 13, 16 5, 11 9 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="0.8" />
          <path d="M45 32 C40 28, 39 36, 45 33 C51 36, 50 28, 45 32 Z" fill="#F472B6" stroke="#9D174D" strokeWidth="0.8" />
          <path d="M45 7 L46.2 10 L49 11 L46.2 12 L45 15 L43.8 12 L41 11 L43.8 10 Z" fill="#FDE047" />
        </g>
      )}

      {id === 'arcade' && (
        <g>
          <path d="M7 11 V7 H11 M45 7 H49 V11 M7 31 V35 H11 M45 35 H49 V31" stroke="#22D3EE" strokeWidth="2" fill="none" />
          <rect x="9" y="9" width="14" height="5" fill="#0F172A" stroke="#22D3EE" strokeWidth="0.8" />
          <rect x="33" y="29" width="14" height="5" fill="#0F172A" />
          <circle cx="40" cy="31.5" r="1.4" fill="#4ADE80" />
        </g>
      )}

      {id === 'collage' && (
        <g>
          <rect x="13" y="1" width="5" height="11" rx="2.5" fill="none" stroke="#64748B" strokeWidth="1.5" />
          <circle cx="45" cy="9" r="3.2" fill="#EF4444" />
          <circle cx="44" cy="8" r="1" fill="#FCA5A5" />
          <rect x="8" y="30" width="19" height="6" rx="1" transform="rotate(-4 17 33)" fill="#FEF08A" stroke="#EAB308" strokeWidth="0.8" />
        </g>
      )}
    </svg>
  );
};
