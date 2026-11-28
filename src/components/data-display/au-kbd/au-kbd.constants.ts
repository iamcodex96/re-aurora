/** Literals only: no import from the foundations, so the `/constants` subpath stays standalone. */

/** `auto` detects the platform at render time; `apple` is macOS, iOS and iPadOS; `other` is the rest. */
export const KBD_PLATFORM = {
  auto: 'auto',
  apple: 'apple',
  other: 'other',
} as const;

/** The known key ids. A letter, a digit, a function key or an unknown token has no id. */
export const KBD_KEY = {
  mod: 'mod',
  meta: 'meta',
  ctrl: 'ctrl',
  alt: 'alt',
  shift: 'shift',
  enter: 'enter',
  escape: 'escape',
  tab: 'tab',
  backspace: 'backspace',
  delete: 'delete',
  space: 'space',
  up: 'up',
  down: 'down',
  left: 'left',
  right: 'right',
  home: 'home',
  end: 'end',
  pageup: 'pageup',
  pagedown: 'pagedown',
  capslock: 'capslock',
  plus: 'plus',
} as const;

export type KbdPlatform = (typeof KBD_PLATFORM)[keyof typeof KBD_PLATFORM];
export type KbdResolvedPlatform = Exclude<KbdPlatform, 'auto'>;
export type KbdKeyId = (typeof KBD_KEY)[keyof typeof KBD_KEY];
/** Overrides of the visually hidden key names (never the glyphs), by key id. */
export type KbdKeyNames = Partial<Record<KbdKeyId, string>>;

/** The English names read for each key, per platform. `keyNames` overrides them per element. */
export const KBD_DEFAULT_NAMES: Record<KbdResolvedPlatform, Record<KbdKeyId, string>> = {
  apple: {
    mod: 'Command',
    meta: 'Command',
    ctrl: 'Control',
    alt: 'Option',
    shift: 'Shift',
    enter: 'Return',
    escape: 'Escape',
    tab: 'Tab',
    backspace: 'Delete',
    delete: 'Forward Delete',
    space: 'Space',
    up: 'Up Arrow',
    down: 'Down Arrow',
    left: 'Left Arrow',
    right: 'Right Arrow',
    home: 'Home',
    end: 'End',
    pageup: 'Page Up',
    pagedown: 'Page Down',
    capslock: 'Caps Lock',
    plus: 'Plus',
  },
  other: {
    mod: 'Control',
    meta: 'Meta',
    ctrl: 'Control',
    alt: 'Alt',
    shift: 'Shift',
    enter: 'Enter',
    escape: 'Escape',
    tab: 'Tab',
    backspace: 'Backspace',
    delete: 'Delete',
    space: 'Space',
    up: 'Up Arrow',
    down: 'Down Arrow',
    left: 'Left Arrow',
    right: 'Right Arrow',
    home: 'Home',
    end: 'End',
    pageup: 'Page Up',
    pagedown: 'Page Down',
    capslock: 'Caps Lock',
    plus: 'Plus',
  },
};

const platforms = new Set<string>(Object.values(KBD_PLATFORM));
const keys = new Set<string>(Object.values(KBD_KEY));

export const isKbdPlatform = (value: unknown): value is KbdPlatform =>
  typeof value === 'string' && platforms.has(value);

export const isKbdResolvedPlatform = (value: unknown): value is KbdResolvedPlatform =>
  value === KBD_PLATFORM.apple || value === KBD_PLATFORM.other;

export const isKbdKeyId = (value: unknown): value is KbdKeyId =>
  typeof value === 'string' && keys.has(value);
