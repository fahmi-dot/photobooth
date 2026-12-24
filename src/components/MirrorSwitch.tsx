type Props = { on: boolean; disabled?: boolean; onChange: (on: boolean) => void };

/** One Mirror toggle, shown once the camera is live so the effect is visible while choosing. */
export function MirrorSwitch({ on, disabled, onChange }: Props) {
  return (
    <button
      type="button"
      className={`secondary mirror-toggle ${on ? 'active-chip' : ''}`}
      aria-pressed={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      Mirror
    </button>
  );
}
