type Props = { on: boolean; disabled?: boolean; onChange: (on: boolean) => void };

/** Mirror on/off, shown once the camera is live so the effect is visible while choosing. */
export function MirrorSwitch({ on, disabled, onChange }: Props) {
  return (
    <div className="camera-facing-switch" role="group" aria-label="Mirror kamera">
      <button
        type="button"
        className={`secondary ${on ? 'active-chip' : ''}`}
        aria-pressed={on}
        disabled={disabled}
        onClick={() => onChange(true)}
      >
        Mirror aktif
      </button>
      <button
        type="button"
        className={`secondary ${!on ? 'active-chip' : ''}`}
        aria-pressed={!on}
        disabled={disabled}
        onClick={() => onChange(false)}
      >
        Mirror mati
      </button>
    </div>
  );
}
