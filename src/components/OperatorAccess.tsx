import React, { useEffect, useRef, useState } from 'react';
import { hasPin } from '../domain/gallery';
import { PinDialog } from './PinDialog';

const LONG_PRESS_MS = 3000;

interface Props {
  onUnlock: () => void;
  children: React.ReactNode;
}

// Hidden operator entry: long-press the logo 3s (touch kiosks) or Ctrl+Shift+G.
export const OperatorAccess: React.FC<Props> = ({ onUnlock, children }) => {
  const [pinMode, setPinMode] = useState<'set' | 'enter' | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const open = () => setPinMode(hasPin() ? 'enter' : 'set');
  const cancelPress = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        open();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      cancelPress();
    };
  }, []);

  return (
    <>
      <span
        data-testid="brand-logo"
        className="operator-access"
        onPointerDown={() => {
          cancelPress();
          timer.current = setTimeout(open, LONG_PRESS_MS);
        }}
        onPointerUp={cancelPress}
        onPointerLeave={cancelPress}
        onPointerCancel={cancelPress}
        onContextMenu={(e) => e.preventDefault()}
      >
        {children}
      </span>
      {pinMode && (
        <PinDialog
          mode={pinMode}
          onCancel={() => setPinMode(null)}
          onSuccess={() => {
            setPinMode(null);
            onUnlock();
          }}
        />
      )}
    </>
  );
};
