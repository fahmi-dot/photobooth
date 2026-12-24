/** Which built-in frames visitors can pick: the operator can switch frames off. Stored on this device. */
import { STYLES, type StyleDef } from './styles';

const KEY = 'ourshoots.hiddenStyles';

export function hiddenStyles(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return new Set(Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export const isStyleShown = (id: string) => !hiddenStyles().has(id);

export const visibleStyles = (): StyleDef[] => {
  const hidden = hiddenStyles();
  return STYLES.filter((st) => !hidden.has(st.id));
};

/**
 * Shows or hides one frame. Returns false (and changes nothing) when hiding it would leave
 * visitors with no frame at all.
 */
export function setStyleShown(id: string, shown: boolean): boolean {
  const hidden = hiddenStyles();
  if (!shown && !hidden.has(id) && visibleStyles().length <= 1) return false;
  if (shown) hidden.delete(id);
  else hidden.add(id);
  localStorage.setItem(KEY, JSON.stringify([...hidden]));
  return true;
}
