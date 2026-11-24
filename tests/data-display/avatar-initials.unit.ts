import { describe, expect, it } from 'vitest';
import {
  deriveInitials,
  normalizeInitials,
} from '../../src/components/data-display/au-avatar/internal/initials';

/**
 * Accented and emoji inputs are written with escapes so an editor or formatter cannot normalize
 * them and make a case pass for the wrong reason.
 */
const E_ACUTE = 'é'; // é, one code point
const CAPITAL_E_ACUTE = 'É'; // É, one code point
const E_PLUS_ACUTE = 'É'; // E followed by a combining acute accent: one grapheme, two code points
const TECHNOLOGIST = '\u{1F469}‍\u{1F4BB}'; // woman technologist: three code points, one grapheme

describe('Given deriveInitials (spec phase5-step6-divider-avatar, AV-D4)', () => {
  it('AC-6.AVU1 When the label has several words, Then the first letters of the first and last words are used', () => {
    expect(deriveInitials('Ada Lovelace')).toBe('AL');
    expect(deriveInitials('  ada   king  lovelace ')).toBe('AL');
  });

  it('AC-6.AVU1 When the label is one word, Then one initial is used', () => {
    expect(deriveInitials('Plato')).toBe('P');
    expect(deriveInitials('李小龍')).toBe('李');
  });

  it('AC-6.AVU1 When the first letter is accented, Then it is upper-cased whole, precomposed or combining', () => {
    expect(deriveInitials(`${E_ACUTE}mile zola`)).toBe(`${CAPITAL_E_ACUTE}Z`);
    expect(deriveInitials(`${CAPITAL_E_ACUTE}mile Zola`)).toBe(`${CAPITAL_E_ACUTE}Z`);
    // The combining mark stays with its letter: the first grapheme is E + U+0301, not E alone.
    expect(deriveInitials(`${E_PLUS_ACUTE}mile Zola`)).toBe(`${E_PLUS_ACUTE}Z`);
    expect(deriveInitials(`${E_PLUS_ACUTE}mile Zola`)).not.toBe('EZ');
  });

  it('AC-6.AVU1 When a word starts with an emoji or a symbol, Then the word is skipped', () => {
    expect(deriveInitials(TECHNOLOGIST)).toBe('');
    expect(deriveInitials(`${TECHNOLOGIST} Grace Hopper`)).toBe('GH');
    expect(deriveInitials('(she/her) Ada')).toBe('A');
  });

  it('AC-6.AVU1 When a word starts with a number, Then the number is kept', () => {
    expect(deriveInitials('3M Company')).toBe('3C');
  });

  it('AC-6.AVU1 When the label is blank or not a string, Then the result is empty', () => {
    for (const value of ['', '   ', undefined, null, 42]) {
      expect(deriveInitials(value)).toBe('');
    }
  });
});

describe('Given normalizeInitials (spec phase5-step6-divider-avatar, AV-D3, AV-D11)', () => {
  it('AC-6.AVU2 When the text has spaces, Then it is trimmed and kept as written', () => {
    expect(normalizeInitials(' ab ')).toBe('ab');
    expect(normalizeInitials('+12')).toBe('+12');
  });

  it('AC-6.AVU2 When the text is longer than three graphemes, Then it is cut to three', () => {
    expect(normalizeInitials('abcd')).toBe('abc');
  });

  it('AC-6.AVU2 When the text is four emoji sequences, Then three whole sequences are kept', () => {
    expect(normalizeInitials(TECHNOLOGIST.repeat(4))).toBe(TECHNOLOGIST.repeat(3));
  });

  it('AC-6.AVU2 When the text is blank or not a string, Then the result is empty', () => {
    for (const value of ['', '  ', 7, undefined, null]) expect(normalizeInitials(value)).toBe('');
  });

  it('AC-6.AVU2 When Intl.Segmenter is missing, Then deriveInitials falls back to code points', () => {
    const intl = Intl as { Segmenter?: unknown };
    const original = intl.Segmenter;
    expect(
      original,
      'this runtime must provide Intl.Segmenter for the case to mean anything',
    ).toBeDefined();
    try {
      Reflect.deleteProperty(intl, 'Segmenter');
      expect(intl.Segmenter).toBeUndefined();
      expect(deriveInitials('Ada Lovelace')).toBe('AL');
      expect(normalizeInitials('abcd')).toBe('abc');
    } finally {
      intl.Segmenter = original;
    }
    expect(deriveInitials('Ada Lovelace')).toBe('AL');
  });
});
