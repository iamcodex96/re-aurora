export const TABS_ORIENTATIONS = {
  horizontal: 'horizontal',
  vertical: 'vertical',
} as const;

export type TabsOrientation = (typeof TABS_ORIENTATIONS)[keyof typeof TABS_ORIENTATIONS];

export const TABS_ACTIVATIONS = {
  manual: 'manual',
  automatic: 'automatic',
} as const;

export type TabsActivation = (typeof TABS_ACTIVATIONS)[keyof typeof TABS_ACTIVATIONS];

const tabsOrientationValues = new Set<string>(Object.values(TABS_ORIENTATIONS));
const tabsActivationValues = new Set<string>(Object.values(TABS_ACTIVATIONS));

export const isTabsOrientation = (value: unknown): value is TabsOrientation =>
  typeof value === 'string' && tabsOrientationValues.has(value);

export const isTabsActivation = (value: unknown): value is TabsActivation =>
  typeof value === 'string' && tabsActivationValues.has(value);
