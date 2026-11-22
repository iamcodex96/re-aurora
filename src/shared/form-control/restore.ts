/** Extracts a text value from browser form-state restoration; non-text state yields `undefined`. */
export function restoredText(state: string | File | FormData | null): string | undefined {
  return typeof state === 'string' ? state : undefined;
}

/** Extracts a checked state from browser form-state restoration; anything but our own states yields `undefined`. */
export function restoredChecked(state: string | File | FormData | null): boolean | undefined {
  if (state === 'checked') return true;
  if (state === 'unchecked') return false;
  return undefined;
}
