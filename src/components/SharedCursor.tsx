import React, { useEffect, useState } from 'react';
import { ldrLink } from '../domain/ldrLink';

type Area = 'room' | 'edit';

/**
 * LDR pair: sends this side's pointer (as 0..1 of the target box) and draws the partner's, so each
 * sees where the other points. The target must be position: relative; the cursor is drawn inside it.
 */
export const SharedCursor: React.FC<{ area: Area; target: React.RefObject<HTMLElement | null> }> = ({ area, target }) => {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);

  useEffect(() => {
    let last = 0;
    let inside = false;
    let hide: ReturnType<typeof setTimeout> | undefined;
    const gone = () => {
      if (inside) ldrLink.send({ type: 'cursor', area, x: -1, y: -1 });
      inside = false;
    };
    const move = (e: PointerEvent) => {
      const el = target.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;
      const y = (e.clientY - r.top) / r.height;
      if (x < 0 || x > 1 || y < 0 || y > 1) return gone();
      const now = performance.now();
      if (inside && now - last < 40) return; // ~25 updates a second is smooth enough
      last = now;
      inside = true;
      ldrLink.send({ type: 'cursor', area, x: +x.toFixed(4), y: +y.toFixed(4) });
    };
    const off = ldrLink.on((m) => {
      if (m.type !== 'cursor') return;
      clearTimeout(hide);
      if (m.area !== area || m.x < 0) return setPos(null);
      setPos({ x: m.x, y: m.y });
      hide = setTimeout(() => setPos(null), 5000); // a still pointer fades out
    });
    const offClose = ldrLink.onClose(() => setPos(null));
    window.addEventListener('pointermove', move);
    document.documentElement.addEventListener('pointerleave', gone);
    return () => {
      gone();
      off();
      offClose();
      clearTimeout(hide);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', gone);
    };
  }, [area, target]);

  if (!pos) return null;
  return (
    <div className="partner-cursor" style={{ left: `${pos.x * 100}%`, top: `${pos.y * 100}%` }} aria-hidden="true">
      <svg width="22" height="22" viewBox="0 0 24 24">
        <path d="M3 2 L20 11 L12 13 L9 21 Z" fill="#F472B6" stroke="#161614" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span>Pasangan</span>
    </div>
  );
};
