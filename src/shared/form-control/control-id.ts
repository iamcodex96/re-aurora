const sequences = new Map<string, number>();

/** Creates a document-unique control ID such as `aurora-input-1`, counted per prefix. */
export function createControlId(prefix: string): string {
  const next = (sequences.get(prefix) ?? 0) + 1;
  sequences.set(prefix, next);
  return `aurora-${prefix}-${next}`;
}

/** IDs of the hint and error elements that belong to a control ID. */
export function controlDescriptionIds(id: string): { hint: string; error: string } {
  return { hint: `${id}-hint`, error: `${id}-error` };
}
