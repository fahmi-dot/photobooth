export type CountdownEvent = number | 'captured';

/**
 * Emits N..1 at one-second intervals, then emits 'captured' one second after 1.
 * Resolves immediately when aborted via AbortSignal.
 */
export function runCountdown(
  cb: (e: CountdownEvent) => void,
  signal: AbortSignal,
  seconds: 3 | 5 = 3,
): Promise<void> {
  return new Promise<void>((resolve) => {
    if (signal.aborted) {
      resolve();
      return;
    }

    let n: number = seconds;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
      signal.removeEventListener('abort', onAbort);
    };

    const onAbort = () => {
      cleanup();
      resolve();
    };

    signal.addEventListener('abort', onAbort, { once: true });

    const tick = () => {
      if (signal.aborted) {
        onAbort();
        return;
      }
      if (n >= 1) {
        cb(n);
        n -= 1;
        timer = setTimeout(tick, 1000);
      } else {
        cleanup();
        cb('captured');
        resolve();
      }
    };

    tick();
  });
}
