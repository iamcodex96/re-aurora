/** The parts of a `KeyboardEvent` that decide whether a key starts a removal. */
export interface RemoveKeyInput {
  key: string;
  altKey?: boolean;
  /** Shift does not change the meaning of Delete or Backspace. */
  shiftKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
}

/**
 * Delete or Backspace with no Alt, Ctrl or Meta, that is not an auto-repeat and not part of an IME
 * composition (CH-D7). A held key must not walk along a row removing one chip after another.
 */
export function isRemoveKey(input: RemoveKeyInput): boolean {
  if (input.key !== 'Delete' && input.key !== 'Backspace') return false;
  if (input.altKey || input.ctrlKey || input.metaKey) return false;
  if (input.repeat || input.isComposing) return false;
  return true;
}
