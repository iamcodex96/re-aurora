import { COLOR } from '../../../foundations/constants';

/**
 * The four `au-alert` variants, value for value (`tests/feedback/au-toast.constants.unit.ts`
 * pins the equality). They come from the shared `COLOR` constants, as `au-alert` does:
 * `scripts/copy-generated-foundations.mjs` ships the generated module that `foundations/constants`
 * re-exports from, and `scripts/check-package.mjs` follows the service's imports to it.
 */
export const TOAST_VARIANT = {
  info: COLOR.info,
  success: COLOR.success,
  warning: COLOR.warning,
  danger: COLOR.danger,
} as const;

/** Overrides of the announcer a toast is written to. When unset, the variant decides (R8). */
export const TOAST_LIVE = {
  polite: 'polite',
  assertive: 'assertive',
} as const;

/** Why a toast is about to be dismissed. Programmatic dismissals dispatch no event (R17). */
export const TOAST_DISMISS_REASON = {
  dismissButton: 'dismiss-button',
  timeout: 'timeout',
  action: 'action',
} as const;

/** Viewport corner or edge of the stack (D.3.5). `start` and `end` are inline sides. */
export const TOAST_REGION_PLACEMENT = {
  topStart: 'top-start',
  topCenter: 'top-center',
  topEnd: 'top-end',
  bottomStart: 'bottom-start',
  bottomCenter: 'bottom-center',
  bottomEnd: 'bottom-end',
} as const;

export const TOAST_DEFAULT_DISMISS_LABEL = 'Dismiss';
export const TOAST_REGION_DEFAULT_LABEL = 'Notifications';
export const TOAST_REGION_DEFAULT_PLACEMENT = TOAST_REGION_PLACEMENT.bottomEnd;
export const TOAST_REGION_DEFAULT_MAX_VISIBLE = 3;

/** Default `duration` in ms for `info`, `success` and `warning` (R6). A `danger` toast is persistent. */
export const TOAST_DEFAULT_DURATION = 6000;

/** Plural aliases follow the naming convention used by existing component APIs. */
export const TOAST_VARIANTS = TOAST_VARIANT;
export const TOAST_LIVES = TOAST_LIVE;
export const TOAST_DISMISS_REASONS = TOAST_DISMISS_REASON;
export const TOAST_REGION_PLACEMENTS = TOAST_REGION_PLACEMENT;

export type ToastVariant = (typeof TOAST_VARIANT)[keyof typeof TOAST_VARIANT];
export type ToastLive = (typeof TOAST_LIVE)[keyof typeof TOAST_LIVE];
export type ToastDismissReason = (typeof TOAST_DISMISS_REASON)[keyof typeof TOAST_DISMISS_REASON];
export type ToastRegionPlacement =
  (typeof TOAST_REGION_PLACEMENT)[keyof typeof TOAST_REGION_PLACEMENT];

const variants = new Set<string>(Object.values(TOAST_VARIANT));
const liveValues = new Set<string>(Object.values(TOAST_LIVE));
const dismissReasons = new Set<string>(Object.values(TOAST_DISMISS_REASON));
const placements = new Set<string>(Object.values(TOAST_REGION_PLACEMENT));

export const isToastVariant = (value: unknown): value is ToastVariant =>
  typeof value === 'string' && variants.has(value);

export const isToastLive = (value: unknown): value is ToastLive =>
  typeof value === 'string' && liveValues.has(value);

export const isToastDismissReason = (value: unknown): value is ToastDismissReason =>
  typeof value === 'string' && dismissReasons.has(value);

export const isToastRegionPlacement = (value: unknown): value is ToastRegionPlacement =>
  typeof value === 'string' && placements.has(value);
