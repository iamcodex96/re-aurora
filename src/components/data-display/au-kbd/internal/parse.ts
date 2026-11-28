import { KBD_KEY, type KbdKeyId } from '../au-kbd.constants';

/** One key of a combination. A known key has an `id`; any other token keeps its text as written (letters and F-keys normalized). */
export interface KbdToken {
  id: KbdKeyId | null;
  text: string;
}

export interface KbdParseResult {
  tokens: KbdToken[];
  /** True when an empty token was dropped (`Ctrl+`, `+K`, `Ctrl++K`). */
  malformed: boolean;
}

/** Case-insensitive aliases (KD-D4, spec section 3.3). */
const ALIASES: Record<string, KbdKeyId> = {
  mod: KBD_KEY.mod,
  meta: KBD_KEY.meta,
  cmd: KBD_KEY.meta,
  command: KBD_KEY.meta,
  super: KBD_KEY.meta,
  win: KBD_KEY.meta,
  ctrl: KBD_KEY.ctrl,
  control: KBD_KEY.ctrl,
  alt: KBD_KEY.alt,
  option: KBD_KEY.alt,
  opt: KBD_KEY.alt,
  shift: KBD_KEY.shift,
  enter: KBD_KEY.enter,
  return: KBD_KEY.enter,
  escape: KBD_KEY.escape,
  esc: KBD_KEY.escape,
  tab: KBD_KEY.tab,
  backspace: KBD_KEY.backspace,
  delete: KBD_KEY.delete,
  del: KBD_KEY.delete,
  space: KBD_KEY.space,
  arrowup: KBD_KEY.up,
  up: KBD_KEY.up,
  arrowdown: KBD_KEY.down,
  down: KBD_KEY.down,
  arrowleft: KBD_KEY.left,
  left: KBD_KEY.left,
  arrowright: KBD_KEY.right,
  right: KBD_KEY.right,
  home: KBD_KEY.home,
  end: KBD_KEY.end,
  pageup: KBD_KEY.pageup,
  pgup: KBD_KEY.pageup,
  pagedown: KBD_KEY.pagedown,
  pgdn: KBD_KEY.pagedown,
  capslock: KBD_KEY.capslock,
  plus: KBD_KEY.plus,
};

const FUNCTION_KEY = /^f([1-9]|1\d|2[0-4])$/i;

const PLUS: KbdToken = { id: KBD_KEY.plus, text: KBD_KEY.plus };

/** A single character and an F-key are upper-cased; any other text is kept as written. */
export function normalizeKbdText(raw: string): string {
  return Array.from(raw).length === 1 || FUNCTION_KEY.test(raw) ? raw.toUpperCase() : raw;
}

function toToken(raw: string): KbdToken {
  const id = Object.hasOwn(ALIASES, raw.toLowerCase()) ? ALIASES[raw.toLowerCase()] : undefined;
  if (id !== undefined) return { id, text: id };
  return { id: null, text: normalizeKbdText(raw) };
}

/**
 * Parse one key combination (KD-D2). Pure. `+` separates keys; a lone `+` and a trailing `++`
 * are the plus key. Empty tokens are dropped and flag the input as malformed. Order is kept.
 */
export function parseKbdKeys(input: unknown): KbdParseResult {
  if (typeof input !== 'string') return { tokens: [], malformed: false };
  const value = input.trim();
  if (value === '') return { tokens: [], malformed: false };
  if (value === '+') return { tokens: [{ ...PLUS }], malformed: false };

  const trailingPlus = value.endsWith('++');
  const rest = trailingPlus ? value.slice(0, -2) : value;
  let malformed = false;
  const tokens: KbdToken[] = [];
  if (rest !== '' || !trailingPlus) {
    for (const part of rest.split('+')) {
      const raw = part.trim();
      if (raw === '') malformed = true;
      else tokens.push(toToken(raw));
    }
  } else {
    malformed = true;
  }
  if (trailingPlus) tokens.push({ ...PLUS });
  return { tokens, malformed };
}
