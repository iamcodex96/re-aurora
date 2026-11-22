export const RADIO_GROUP_ORIENTATIONS = {
  vertical: 'vertical',
  horizontal: 'horizontal',
} as const;

export type RadioGroupOrientation =
  (typeof RADIO_GROUP_ORIENTATIONS)[keyof typeof RADIO_GROUP_ORIENTATIONS];

const radioGroupOrientationValues = new Set<string>(Object.values(RADIO_GROUP_ORIENTATIONS));

export const isRadioGroupOrientation = (value: unknown): value is RadioGroupOrientation =>
  typeof value === 'string' && radioGroupOrientationValues.has(value);
