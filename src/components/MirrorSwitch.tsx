import { MirrorIcon } from './Icons';

type Props = { on: boolean; disabled?: boolean; onChange: (on: boolean) => void };

/** One Mirror toggle, styled like the Grid and Timer toolbar buttons. */
export function MirrorSwitch({ on, disabled, onChange }: Props) {
  return (
    <button
      type="button"
      className={`secondary mirror-toggle ${on ? 'active-chip' : ''}`}
      aria-pressed={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <MirrorIcon size={16} />
      <span>Mirror</span>
    </button>
  );
}
