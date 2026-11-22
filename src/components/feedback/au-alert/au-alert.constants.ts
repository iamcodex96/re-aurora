import { COLOR } from '../../../foundations/constants';

export const ALERT_VARIANT = {
  info: COLOR.info,
  success: COLOR.success,
  warning: COLOR.warning,
  danger: COLOR.danger,
} as const;

/** Overrides of the live-region role. When unset, the variant decides. */
export const ALERT_LIVE = {
  polite: 'polite',
  assertive: 'assertive',
  off: 'off',
} as const;

export const ALERT_DEFAULT_DISMISS_LABEL = 'Dismiss';

/** Plural alias follows the naming convention used by existing component APIs. */
export const ALERT_VARIANTS = ALERT_VARIANT;

export type AlertVariant = (typeof ALERT_VARIANT)[keyof typeof ALERT_VARIANT];
export type AlertLive = (typeof ALERT_LIVE)[keyof typeof ALERT_LIVE];

const variants = new Set<string>(Object.values(ALERT_VARIANT));
const liveValues = new Set<string>(Object.values(ALERT_LIVE));

export const isAlertVariant = (value: unknown): value is AlertVariant =>
  typeof value === 'string' && variants.has(value);

export const isAlertLive = (value: unknown): value is AlertLive =>
  typeof value === 'string' && liveValues.has(value);
