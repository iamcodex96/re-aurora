/**
 * Resolves a requested component size against the subset supported by that component.
 * Unknown values fall back without producing warnings or arbitrary CSS classes.
 */
export function resolveSize<const Supported extends readonly string[]>(
  value: unknown,
  supported: Supported,
  fallback: Supported[number],
): Supported[number] {
  return typeof value === 'string' && (supported as readonly string[]).includes(value)
    ? (value as Supported[number])
    : fallback;
}
