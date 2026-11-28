// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { describeKbdKey } from '../../src/components/data-display/au-kbd/internal/describe';
import type { KbdKeyId } from '../../src/components/data-display/au-kbd/au-kbd.types';

const known = (id: KbdKeyId) => ({ id, text: id });

/** Every row of the key table (spec section 3.3): `[id, apple glyph, apple name, other glyph, other name]`. */
const TABLE: ReadonlyArray<readonly [KbdKeyId, string, string, string, string]> = [
  ['mod', '⌘', 'Command', 'Ctrl', 'Control'],
  ['meta', '⌘', 'Command', 'Meta', 'Meta'],
  ['ctrl', '⌃', 'Control', 'Ctrl', 'Control'],
  ['alt', '⌥', 'Option', 'Alt', 'Alt'],
  ['shift', '⇧', 'Shift', 'Shift', 'Shift'],
  ['enter', '↩', 'Return', 'Enter', 'Enter'],
  ['escape', 'Esc', 'Escape', 'Esc', 'Escape'],
  ['tab', '⇥', 'Tab', 'Tab', 'Tab'],
  ['backspace', '⌫', 'Delete', 'Backspace', 'Backspace'],
  ['delete', '⌦', 'Forward Delete', 'Del', 'Delete'],
  ['space', 'Space', 'Space', 'Space', 'Space'],
  ['up', '↑', 'Up Arrow', '↑', 'Up Arrow'],
  ['down', '↓', 'Down Arrow', '↓', 'Down Arrow'],
  ['left', '←', 'Left Arrow', '←', 'Left Arrow'],
  ['right', '→', 'Right Arrow', '→', 'Right Arrow'],
  ['home', 'Home', 'Home', 'Home', 'Home'],
  ['end', 'End', 'End', 'End', 'End'],
  ['pageup', 'PgUp', 'Page Up', 'PgUp', 'Page Up'],
  ['pagedown', 'PgDn', 'Page Down', 'PgDn', 'Page Down'],
  ['capslock', '⇪', 'Caps Lock', 'Caps Lock', 'Caps Lock'],
  ['plus', '+', 'Plus', '+', 'Plus'],
];

describe('Given describeKbdKey (spec phase5-step9-kbd, KD-D4)', () => {
  for (const [id, appleGlyph, appleName, otherGlyph, otherName] of TABLE) {
    it(`AC-9.KBU2 When ${id} is described, Then apple gives ${appleGlyph} / ${appleName} and other gives ${otherGlyph} / ${otherName}`, () => {
      expect(describeKbdKey(known(id), 'apple')).toEqual({ glyph: appleGlyph, name: appleName });
      expect(describeKbdKey(known(id), 'other')).toEqual({ glyph: otherGlyph, name: otherName });
    });
  }

  it('AC-9.KBU2 When a name override is given, Then it replaces the name only, and a blank override is ignored', () => {
    expect(describeKbdKey(known('mod'), 'apple', { mod: 'Commande' })).toEqual({
      glyph: '⌘',
      name: 'Commande',
    });
    expect(describeKbdKey(known('shift'), 'apple', { shift: '  ' })).toEqual({
      glyph: '⇧',
      name: 'Shift',
    });
    expect(describeKbdKey(known('mod'), 'other', { mod: 'Contrôle' })).toEqual({
      glyph: 'Ctrl',
      name: 'Contrôle',
    });
  });

  it('AC-9.KBU2 When a letter, a function key or an unknown token is described, Then the glyph equals the name', () => {
    expect(describeKbdKey({ id: null, text: 'k' }, 'apple')).toEqual({ glyph: 'K', name: 'K' });
    expect(describeKbdKey({ id: null, text: 'k' }, 'other')).toEqual({ glyph: 'K', name: 'K' });
    expect(describeKbdKey({ id: null, text: '5' }, 'other')).toEqual({ glyph: '5', name: '5' });
    expect(describeKbdKey({ id: null, text: 'f5' }, 'other')).toEqual({ glyph: 'F5', name: 'F5' });
    expect(describeKbdKey({ id: null, text: 'Hyper' }, 'apple')).toEqual({
      glyph: 'Hyper',
      name: 'Hyper',
    });
  });
});
