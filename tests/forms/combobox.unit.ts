import { describe, expect, it } from 'vitest';
import {
  filterOptions,
  normalizeOptions,
  resultsText,
} from '../../src/components/forms/internal/combobox';

/** Fixture F5 (spec phase5-step7, section 5.7). */
const F5 = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France', disabled: true },
  { value: 'fi', label: 'Finland' },
  { value: 'ie', label: 'Éire' },
];
const labels = (options: ReadonlyArray<{ label: string }>): string[] =>
  options.map((option) => option.label);

describe('Given filterOptions (spec phase5-step7, CX-D3)', () => {
  it('AC-7.CXU1 When the mode is contains, Then the label matches anywhere, case-insensitively', () => {
    expect(labels(filterOptions(F5, 'f', 'contains', 'en'))).toEqual(['France', 'Finland']);
    expect(labels(filterOptions(F5, 'in', 'contains', 'en'))).toEqual(['Finland']);
  });

  it('AC-7.CXU1 When the mode is starts-with, Then only a label that begins with the query matches', () => {
    expect(labels(filterOptions(F5, 'F', 'starts-with', 'en'))).toEqual(['France', 'Finland']);
    expect(filterOptions(F5, 'in', 'starts-with', 'en')).toEqual([]);
  });

  it('AC-7.CXU1 When the query has no accent and the label has one, Then the combining marks are ignored', () => {
    expect(labels(filterOptions(F5, 'eire', 'contains', 'en'))).toEqual(['Éire']);
    expect(labels(filterOptions(F5, 'ÉIRE', 'starts-with', 'en'))).toEqual(['Éire']);
  });

  it('AC-7.CXU1 When the query is empty, Then every option is returned in order', () => {
    expect(labels(filterOptions(F5, '', 'contains', 'en'))).toEqual([
      'Germany',
      'France',
      'Finland',
      'Éire',
    ]);
  });

  it('AC-7.CXU1 When the mode is none, Then the options are returned as given whatever the query', () => {
    expect(labels(filterOptions(F5, 'zz', 'none', 'en'))).toEqual([
      'Germany',
      'France',
      'Finland',
      'Éire',
    ]);
  });

  it('AC-7.CXU1 When the locale lower-cases differently, Then the query and the label use the same locale', () => {
    const turkish = [{ value: 'a', label: 'İstanbul' }];
    expect(labels(filterOptions(turkish, 'i', 'starts-with', 'tr'))).toEqual(['İstanbul']);
  });
});

describe('Given normalizeOptions (spec phase5-step7, CX-D2)', () => {
  it('AC-7.CXU2 When entries are invalid or repeat a value, Then only the first valid entry stays and 3 are reported dropped', () => {
    const result = normalizeOptions([
      { value: 'a', label: 'A' },
      { value: 'a', label: 'A2' },
      { value: 1, label: 'X' },
      { value: 'b', label: '  ' },
      null,
    ]);

    expect(result.options).toEqual([{ value: 'a', label: 'A' }]);
    expect(result.dropped).toBe(3);
  });

  it('AC-7.CXU2 When an entry is valid, Then disabled and description are kept only when well formed', () => {
    const result = normalizeOptions([
      { value: 'a', label: 'A', disabled: true, description: 'First' },
      { value: 'b', label: 'B', disabled: 'yes', description: 3 },
    ]);

    expect(result.options).toEqual([
      { value: 'a', label: 'A', disabled: true, description: 'First' },
      { value: 'b', label: 'B' },
    ]);
    expect(result.dropped).toBe(0);
  });

  it('AC-7.CXU2 When the input is not an array, Then there are no options and nothing is dropped', () => {
    expect(normalizeOptions(undefined)).toEqual({ options: [], dropped: 0 });
    expect(normalizeOptions('x')).toEqual({ options: [], dropped: 0 });
  });
});

describe('Given resultsText (spec phase5-step7, CX-D11)', () => {
  it('AC-7.CXU3 When the count is 0, 1 or many with the default labels, Then the texts are No results, 1 result and N results', () => {
    expect(resultsText({ count: 0, labels: {}, locale: 'en' })).toBe('No results');
    expect(resultsText({ count: 1, labels: {}, locale: 'en' })).toBe('1 result');
    expect(resultsText({ count: 2, labels: {}, locale: 'en' })).toBe('2 results');
  });

  it('AC-7.CXU3 When the count is 1234 with a localized label and locale de, Then the number is formatted for the locale', () => {
    expect(resultsText({ count: 1234, labels: { results: '{count} Treffer' }, locale: 'de' })).toBe(
      '1.234 Treffer',
    );
  });

  it('AC-7.CXU3 When a label is blank, Then the default is used', () => {
    expect(resultsText({ count: 0, labels: { noResults: '   ' }, locale: 'en' })).toBe(
      'No results',
    );
    expect(resultsText({ count: 0, labels: { noResults: 'Nichts' }, locale: 'en' })).toBe('Nichts');
  });
});
