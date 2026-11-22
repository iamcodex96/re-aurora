type DefinedAttributes<T> = {
  [Key in keyof T]?: Exclude<T[Key], undefined>;
};

/**
 * Removes only `undefined` values from a native-attribute object before it is
 * spread into Stencil JSX. False, zero, empty strings, and null remain intact.
 */
export function omitUndefinedAttributes<T extends Record<string, unknown>>(
  attributes: T,
): DefinedAttributes<T> {
  const defined: Partial<Record<keyof T, unknown>> = {};

  for (const key of Object.keys(attributes) as Array<keyof T>) {
    const value = attributes[key];
    if (value !== undefined) defined[key] = value;
  }

  return defined as DefinedAttributes<T>;
}

/** Keeps the enumerated HTML spellcheck attribute explicit for both boolean values. */
export function syncSpellcheckAttribute(
  element: Element | undefined,
  value: boolean | undefined,
): void {
  if (!element) return;

  if (value === undefined) {
    element.removeAttribute('spellcheck');
    return;
  }

  // Stencil treats false as a removable boolean JSX attribute, but spellcheck
  // is an enumerated HTML attribute and requires the literal string "false".
  element.setAttribute('spellcheck', value ? 'true' : 'false');
}
