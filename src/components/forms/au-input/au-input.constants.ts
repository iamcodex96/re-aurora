export const INPUT_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export const INPUT_TYPES = {
  text: 'text',
  email: 'email',
  password: 'password',
  number: 'number',
  search: 'search',
  tel: 'tel',
  url: 'url',
  date: 'date',
  dateTimeLocal: 'datetime-local',
  month: 'month',
  time: 'time',
  week: 'week',
} as const;

export const INPUT_MODES = {
  none: 'none',
  text: 'text',
  decimal: 'decimal',
  numeric: 'numeric',
  tel: 'tel',
  search: 'search',
  email: 'email',
  url: 'url',
} as const;

export type InputSize = (typeof INPUT_SIZES)[keyof typeof INPUT_SIZES];
export type InputType = (typeof INPUT_TYPES)[keyof typeof INPUT_TYPES];
export type InputMode = (typeof INPUT_MODES)[keyof typeof INPUT_MODES];

const inputSizeValues = new Set<string>(Object.values(INPUT_SIZES));
const inputTypeValues = new Set<string>(Object.values(INPUT_TYPES));
const inputModeValues = new Set<string>(Object.values(INPUT_MODES));

export const isInputSize = (value: unknown): value is InputSize =>
  typeof value === 'string' && inputSizeValues.has(value);

export const isInputType = (value: unknown): value is InputType =>
  typeof value === 'string' && inputTypeValues.has(value);

export const isInputMode = (value: unknown): value is InputMode =>
  typeof value === 'string' && inputModeValues.has(value);
