/**
 * The icons that Aurora's own components render (spec `docs/specs/phase5-step8-foundations.md`, IC-D2).
 * Each one is its own lazy chunk, so a built-in component shows its icons with zero consumer setup and
 * without the Lucide import map or the names list. A test pins this map to the icon literals used in
 * `src/components` (AC-8.IC6): add the icon here when a component starts to render one.
 */
export const CORE_ICON_IMPORTERS: Readonly<Record<string, () => Promise<{ default: unknown }>>> = {
  x: () => import('@lucide/icons/icons/x'),
  check: () => import('@lucide/icons/icons/check'),
  plus: () => import('@lucide/icons/icons/plus'),
  minus: () => import('@lucide/icons/icons/minus'),
  info: () => import('@lucide/icons/icons/info'),
  'circle-check': () => import('@lucide/icons/icons/circle-check'),
  'triangle-alert': () => import('@lucide/icons/icons/triangle-alert'),
  'octagon-alert': () => import('@lucide/icons/icons/octagon-alert'),
  copy: () => import('@lucide/icons/icons/copy'),
  'copy-check': () => import('@lucide/icons/icons/copy-check'),
  'circle-x': () => import('@lucide/icons/icons/circle-x'),
  'user-round': () => import('@lucide/icons/icons/user-round'),
  'trending-up': () => import('@lucide/icons/icons/trending-up'),
  'trending-down': () => import('@lucide/icons/icons/trending-down'),
};
