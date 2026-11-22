/** The form value and restore state of a checkable control; an unchecked control submits nothing. */
export function checkableFormValue(
  checked: boolean,
  value: string,
): { value: string | null; state: 'checked' | 'unchecked' } {
  return { value: checked ? value : null, state: checked ? 'checked' : 'unchecked' };
}
