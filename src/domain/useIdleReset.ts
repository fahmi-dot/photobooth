import { useCallback, useEffect, useRef, useState } from 'react';

type Opts = { timeoutMs: number; warnMs: number; paused: boolean; onReset: () => void };

const ACTIVITY = ['pointerdown', 'keydown', 'wheel', 'touchstart'] as const;

export function useIdleReset({ timeoutMs, warnMs, paused, onReset }: Opts): {
  secondsLeft: number | null;
  stay: () => void;
} {
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);
  const onResetRef = useRef(onReset);
  onResetRef.current = onReset;

  const clear = () => {
    timers.current.forEach((t) => clearTimeout(t));
    timers.current = [];
    setSecondsLeft(null);
  };

  const restart = useCallback(() => {
    clear();
    for (let s = Math.ceil(warnMs / 1000); s > 0; s--) {
      timers.current.push(setTimeout(() => setSecondsLeft(s), timeoutMs - s * 1000));
    }
    timers.current.push(setTimeout(() => onResetRef.current(), timeoutMs));
  }, [timeoutMs, warnMs]);

  useEffect(() => {
    if (paused) {
      clear();
      return;
    }
    restart();
    ACTIVITY.forEach((ev) => document.addEventListener(ev, restart, { passive: true }));
    return () => {
      ACTIVITY.forEach((ev) => document.removeEventListener(ev, restart));
      clear();
    };
  }, [paused, restart]);

  return { secondsLeft, stay: restart };
}
