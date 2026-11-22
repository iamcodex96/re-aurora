/**
 * The value a text control starts with: `defaultValue` applies only when the
 * host has no `value` attribute and `value` is still empty.
 */
export function resolveInitialValue(
  host: Pick<Element, 'hasAttribute'>,
  value: string,
  defaultValue: string | undefined,
): string {
  if (!host.hasAttribute('value') && !value && defaultValue !== undefined) return defaultValue;
  return value;
}
