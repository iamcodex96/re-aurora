/** Extracts a text value from browser form-state restoration; non-text state yields `undefined`. */
export function restoredText(state: string | File | FormData | null): string | undefined {
  return typeof state === 'string' ? state : undefined;
}
