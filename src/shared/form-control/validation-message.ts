export const DEFAULT_VALIDATION_MESSAGE = 'Please check this field.';

/**
 * Picks the message for the custom-invalid state. Precedence: trimmed `error`,
 * then the browser-localized `nativeMessage`, then trimmed `invalidMessage`,
 * then the English default. Blank or whitespace-only values are skipped.
 */
export function resolveValidationMessage(input: {
  error?: string | undefined;
  nativeMessage?: string | undefined;
  invalidMessage?: string | undefined;
}): string {
  return (
    input.error?.trim() ||
    input.nativeMessage?.trim() ||
    input.invalidMessage?.trim() ||
    DEFAULT_VALIDATION_MESSAGE
  );
}
