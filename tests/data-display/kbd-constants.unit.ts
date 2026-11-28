// @vitest-environment node
import { describe, expect, it } from 'vitest';
import {
  KBD_DEFAULT_NAMES,
  KBD_KEY,
  KBD_PLATFORM,
  isKbdKeyId,
  isKbdPlatform,
  isKbdResolvedPlatform,
} from '../../src/components/data-display/au-kbd/au-kbd.constants';

const KEY_IDS = [
  'mod',
  'meta',
  'ctrl',
  'alt',
  'shift',
  'enter',
  'escape',
  'tab',
  'backspace',
  'delete',
  'space',
  'up',
  'down',
  'left',
  'right',
  'home',
  'end',
  'pageup',
  'pagedown',
  'capslock',
  'plus',
];

const REJECTED: unknown[] = ['', 'mac', 'Apple', undefined];

describe('Given the au-kbd constants module (spec phase5-step9-kbd, KD-D14)', () => {
  it('AC-9.KBU4 When read, Then KBD_PLATFORM is exactly auto, apple and other', () => {
    expect(KBD_PLATFORM).toEqual({ auto: 'auto', apple: 'apple', other: 'other' });
  });

  it('AC-9.KBU4 When read, Then KBD_KEY holds exactly the ids of the key table', () => {
    expect(Object.values(KBD_KEY).sort()).toEqual([...KEY_IDS].sort());
    for (const [name, id] of Object.entries(KBD_KEY)) expect(id).toBe(name);
  });

  it('AC-9.KBU4 When read, Then each platform names every key id, and mod is Command or Control', () => {
    expect(Object.keys(KBD_DEFAULT_NAMES).sort()).toEqual(['apple', 'other']);
    expect(Object.keys(KBD_DEFAULT_NAMES.apple).sort()).toEqual([...KEY_IDS].sort());
    expect(Object.keys(KBD_DEFAULT_NAMES.other).sort()).toEqual([...KEY_IDS].sort());
    expect(KBD_DEFAULT_NAMES.apple.mod).toBe('Command');
    expect(KBD_DEFAULT_NAMES.other.mod).toBe('Control');
  });

  it('AC-9.KBU4 When the guards read values, Then each accepts its values and rejects the rest', () => {
    for (const value of Object.values(KBD_PLATFORM)) expect(isKbdPlatform(value)).toBe(true);
    for (const value of Object.values(KBD_KEY)) expect(isKbdKeyId(value)).toBe(true);
    expect(isKbdResolvedPlatform('apple')).toBe(true);
    expect(isKbdResolvedPlatform('other')).toBe(true);
    expect(isKbdResolvedPlatform('auto')).toBe(false);
    for (const value of REJECTED) {
      expect(isKbdPlatform(value)).toBe(false);
      expect(isKbdKeyId(value)).toBe(false);
      expect(isKbdResolvedPlatform(value)).toBe(false);
    }
  });
});
