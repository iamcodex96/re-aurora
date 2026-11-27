import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  SEGMENTED_CONTROL_ORIENTATION,
  SEGMENTED_CONTROL_SIZE,
  SEGMENTED_OPTION_MODE,
  isSegmentedControlOrientation,
  isSegmentedControlSize,
  isSegmentedOptionMode,
  segmentedFormValue,
} from '../../src/components/forms/internal/segmented';
import * as publicConstants from '../../src/components/forms/au-segmented-control/au-segmented-control.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the segmented control constants (spec phase5-step7, section 1)', () => {
  it('AC-7.SGU1 When read, Then the orientation, size and mode constants are exactly the specified keys', () => {
    expect(SEGMENTED_CONTROL_ORIENTATION).toEqual({
      horizontal: 'horizontal',
      vertical: 'vertical',
    });
    expect(Object.keys(SEGMENTED_CONTROL_ORIENTATION)).toEqual(['horizontal', 'vertical']);
    expect(SEGMENTED_CONTROL_SIZE).toEqual({ small: 'small', medium: 'medium', large: 'large' });
    expect(Object.keys(SEGMENTED_CONTROL_SIZE)).toEqual(['small', 'medium', 'large']);
    expect(SEGMENTED_OPTION_MODE).toEqual({ radio: 'radio', toggle: 'toggle' });
    expect(Object.keys(SEGMENTED_OPTION_MODE)).toEqual(['radio', 'toggle']);
  });

  it('AC-7.SGU1 When the guards read values, Then they accept every member and reject the rest', () => {
    for (const value of Object.values(SEGMENTED_CONTROL_ORIENTATION)) {
      expect(isSegmentedControlOrientation(value)).toBe(true);
    }
    for (const value of Object.values(SEGMENTED_CONTROL_SIZE)) {
      expect(isSegmentedControlSize(value)).toBe(true);
    }
    for (const value of Object.values(SEGMENTED_OPTION_MODE)) {
      expect(isSegmentedOptionMode(value)).toBe(true);
    }
    for (const value of ['', 'Horizontal', 'Large', 'Toggle', undefined, null, 1]) {
      expect(isSegmentedControlOrientation(value), String(value)).toBe(false);
      expect(isSegmentedControlSize(value), String(value)).toBe(false);
      expect(isSegmentedOptionMode(value), String(value)).toBe(false);
    }
  });

  it('AC-7.SGU1 When the public constants module is read, Then it equals the shared module and has no runtime relative import', () => {
    expect(publicConstants.SEGMENTED_CONTROL_ORIENTATION).toEqual(SEGMENTED_CONTROL_ORIENTATION);
    expect(publicConstants.SEGMENTED_CONTROL_SIZE).toEqual(SEGMENTED_CONTROL_SIZE);
    expect(publicConstants.SEGMENTED_OPTION_MODE).toEqual(SEGMENTED_OPTION_MODE);
    for (const value of ['', 'Horizontal', undefined]) {
      expect(publicConstants.isSegmentedControlOrientation(value)).toBe(false);
      expect(publicConstants.isSegmentedControlSize(value)).toBe(false);
      expect(publicConstants.isSegmentedOptionMode(value)).toBe(false);
    }
    expect(publicConstants.isSegmentedControlOrientation('vertical')).toBe(true);
    expect(publicConstants.isSegmentedControlSize('small')).toBe(true);
    expect(publicConstants.isSegmentedOptionMode('toggle')).toBe(true);
    // The published sidecar is plain ESM: only `export type` may point away from the file.
    const source = readFileSync(
      resolve(root, 'src/components/forms/au-segmented-control/au-segmented-control.constants.ts'),
      'utf8',
    );
    const runtimeRelative = source
      .split('\n')
      .filter((line) => /\bfrom\s+['"]\./.test(line) && !/^\s*(export|import)\s+type\b/.test(line));
    expect(runtimeRelative).toEqual([]);
  });
});

describe('Given the pure segmentedFormValue (spec phase5-step7, SG-D5)', () => {
  it('AC-7.SGU2 When multiple is false, Then it returns the first value or null', () => {
    expect(segmentedFormValue({ multiple: false, name: 'view', selected: ['grid', 'x'] })).toBe(
      'grid',
    );
    expect(segmentedFormValue({ multiple: false, name: 'view', selected: [] })).toBeNull();
    expect(segmentedFormValue({ multiple: false, name: undefined, selected: ['grid'] })).toBe(
      'grid',
    );
  });

  it('AC-7.SGU2 When multiple is true and the name is tags, Then it returns a FormData whose getAll equals selected in order', () => {
    const value = segmentedFormValue({
      multiple: true,
      name: 'tags',
      selected: ['list', 'board', 'grid'],
    });

    expect(value).toBeInstanceOf(FormData);
    expect((value as FormData).getAll('tags')).toEqual(['list', 'board', 'grid']);
  });

  it('AC-7.SGU2 When multiple is true and the name is unset or blank, or nothing is selected, Then it returns null', () => {
    expect(segmentedFormValue({ multiple: true, name: undefined, selected: ['a'] })).toBeNull();
    expect(segmentedFormValue({ multiple: true, name: '  ', selected: ['a'] })).toBeNull();
    expect(segmentedFormValue({ multiple: true, name: '', selected: ['a'] })).toBeNull();
    expect(segmentedFormValue({ multiple: true, name: 'tags', selected: [] })).toBeNull();
  });
});
