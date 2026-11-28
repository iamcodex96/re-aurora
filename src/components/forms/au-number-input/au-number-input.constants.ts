/**
 * The public constants of the number input (`@re-code/aurora/forms/au-number-input/constants`).
 * Literals only: this file is published as plain ESM, where a relative runtime import without a file
 * extension does not resolve in Node.
 */
export const NUMBER_INPUT_SIZE = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type NumberInputSize = (typeof NUMBER_INPUT_SIZE)[keyof typeof NUMBER_INPUT_SIZE];

/** The default accessible names of the two stepper buttons. */
export const NUMBER_INPUT_DECREMENT_LABEL = 'Decrease';
export const NUMBER_INPUT_INCREMENT_LABEL = 'Increase';

const sizes = new Set<string>(Object.values(NUMBER_INPUT_SIZE));

export const isNumberInputSize = (value: unknown): value is NumberInputSize =>
  typeof value === 'string' && sizes.has(value);
