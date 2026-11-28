import {
  KBD_DEFAULT_NAMES,
  KBD_KEY,
  type KbdKeyId,
  type KbdKeyNames,
  type KbdResolvedPlatform,
} from '../au-kbd.constants';
import { normalizeKbdText, type KbdToken } from './parse';

export interface KbdKeyDescription {
  /** What is drawn. */
  glyph: string;
  /** What is read. Equal to `glyph` when the key is plain text. */
  name: string;
}

const K = KBD_KEY;

/** The drawn glyph of each known key, per platform (spec section 3.3). */
const GLYPHS: Record<KbdResolvedPlatform, Record<KbdKeyId, string>> = {
  apple: {
    [K.mod]: '⌘',
    [K.meta]: '⌘',
    [K.ctrl]: '⌃',
    [K.alt]: '⌥',
    [K.shift]: '⇧',
    [K.enter]: '↩',
    [K.escape]: 'Esc',
    [K.tab]: '⇥',
    [K.backspace]: '⌫',
    [K.delete]: '⌦',
    [K.space]: 'Space',
    [K.up]: '↑',
    [K.down]: '↓',
    [K.left]: '←',
    [K.right]: '→',
    [K.home]: 'Home',
    [K.end]: 'End',
    [K.pageup]: 'PgUp',
    [K.pagedown]: 'PgDn',
    [K.capslock]: '⇪',
    [K.plus]: '+',
  },
  other: {
    [K.mod]: 'Ctrl',
    [K.meta]: 'Meta',
    [K.ctrl]: 'Ctrl',
    [K.alt]: 'Alt',
    [K.shift]: 'Shift',
    [K.enter]: 'Enter',
    [K.escape]: 'Esc',
    [K.tab]: 'Tab',
    [K.backspace]: 'Backspace',
    [K.delete]: 'Del',
    [K.space]: 'Space',
    [K.up]: '↑',
    [K.down]: '↓',
    [K.left]: '←',
    [K.right]: '→',
    [K.home]: 'Home',
    [K.end]: 'End',
    [K.pageup]: 'PgUp',
    [K.pagedown]: 'PgDn',
    [K.capslock]: 'Caps Lock',
    [K.plus]: '+',
  },
};

/**
 * The glyph and the name of one key (KD-D4). Pure. `names` overrides the default **names** of
 * known keys; a blank override is ignored. Any other token reads as it is drawn.
 */
export function describeKbdKey(
  token: KbdToken,
  platform: KbdResolvedPlatform,
  names?: KbdKeyNames,
): KbdKeyDescription {
  if (token.id !== null) {
    const override = names?.[token.id];
    const name =
      typeof override === 'string' && override.trim() !== ''
        ? override.trim()
        : KBD_DEFAULT_NAMES[platform][token.id];
    return { glyph: GLYPHS[platform][token.id], name };
  }
  const glyph = normalizeKbdText(token.text);
  return { glyph, name: glyph };
}
