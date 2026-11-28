import type { BuiltInIconName } from './icon.constants.js';

/**
 * A migration aid: the Lucide icon for each `mdi-*` name that the docs app uses (spec
 * `docs/specs/phase5-step8-foundations.md`, section 7). This module has no runtime import, so loading
 * it never pulls in the `ICONS` names object, and `./icons` does not load it.
 *
 * Every target is a canonical Lucide module (it has its own file in `@lucide/icons`, not one of the
 * deprecated aliases). `github` has no Lucide icon (Lucide ships no brand marks): its target is the
 * consumer-registered `custom:github`, see `registerIcons()`. Fidelity notes: `circle` is filled in mdi,
 * so use `fill="currentColor"`; the `*-outline` and `*-variant` names map to their base shape.
 */
export type MdiLucideTarget = BuiltInIconName | 'custom:github';

const mdiToLucideMap = {
  play: 'play',
  pause: 'pause',
  check: 'check',
  stop: 'square',
  'content-copy': 'copy',
  restart: 'rotate-ccw',
  refresh: 'refresh-cw',
  replay: 'iteration-ccw',
  'code-braces': 'braces',
  'play-circle-outline': 'circle-play',
  'arrow-right': 'arrow-right',
  waveform: 'audio-waveform',
  'tune-variant': 'sliders-horizontal',
  'timeline-clock-outline': 'clock',
  restore: 'undo-2',
  'open-in-new': 'external-link',
  menu: 'menu',
  github: 'custom:github',
  'gesture-tap': 'pointer',
  'flask-outline': 'flask-conical',
  'download-outline': 'download',
  close: 'x',
  'chart-timeline-variant': 'chart-line',
  'chart-bell-curve-cumulative': 'chart-spline',
  'book-open-page-variant-outline': 'book-open',
  'vector-polyline': 'spline',
  'vector-link': 'link',
  'vector-curve': 'spline-pointer',
  tune: 'sliders-vertical',
  'triangle-outline': 'triangle',
  'timeline-text-outline': 'list-collapse',
  target: 'target',
  'swap-horizontal': 'arrow-left-right',
  spring: 'waves-horizontal',
  'source-branch': 'git-branch',
  shimmer: 'sparkles',
  'shape-outline': 'shapes',
  repeat: 'repeat',
  numeric: 'hash',
  'motion-play-outline': 'clapperboard',
  magnify: 'search',
  loading: 'loader-circle',
  'lightning-bolt': 'zap',
  laptop: 'laptop',
  'information-outline': 'info',
  'hexagon-outline': 'hexagon',
  'function-variant': 'square-function',
  'delete-sweep-outline': 'trash',
  'console-line': 'square-terminal',
  console: 'terminal',
  'circle-outline': 'circle',
  circle: 'circle',
  'chevron-right': 'chevron-right',
  'chevron-down': 'chevron-down',
  'check-circle-outline': 'circle-check',
  'chart-timeline-variant-shimmer': 'chart-spline',
  'chart-line-variant': 'chart-line',
  'chart-box-outline': 'chart-column',
  'chart-bell-curve': 'chart-area',
  canvas: 'frame',
  broom: 'brush-cleaning',
  'atom-variant': 'atom',
  asterisk: 'asterisk',
  'arrow-up-right': 'arrow-up-right',
  'arrow-right-bold': 'arrow-big-right',
  'arrow-left': 'arrow-left',
  'arrow-down-right': 'arrow-down-right',
  'arrow-down-bold-box-outline': 'square-arrow-down',
  'arrow-down': 'arrow-down',
  'access-point-network': 'radio-tower',
} as const satisfies Record<string, MdiLucideTarget>;

/** The Lucide target by `mdi-*` name, with the `mdi-` prefix removed. */
export const MDI_TO_LUCIDE: Readonly<typeof mdiToLucideMap> = Object.freeze(mdiToLucideMap);

/**
 * The Lucide target of an `mdi-*` icon name. It trims the value and removes one leading `mdi-`.
 * Anything that is not a known mdi name (including a value that is not a string) gives `undefined`.
 */
export function mdiToLucide(name: unknown): MdiLucideTarget | undefined {
  if (typeof name !== 'string') return undefined;
  const key = name.trim().replace(/^mdi-/, '');
  return Object.hasOwn(MDI_TO_LUCIDE, key)
    ? MDI_TO_LUCIDE[key as keyof typeof MDI_TO_LUCIDE]
    : undefined;
}
