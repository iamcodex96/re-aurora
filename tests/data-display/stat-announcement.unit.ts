import { describe, expect, it } from 'vitest';
import { composeStatAnnouncement } from '../../src/components/data-display/au-stat/internal/announcement';

const FRAME = { label: 'Frame time', value: '16.7', unit: 'ms', trendWord: 'Up', delta: '+3 %' };

describe('Given composeStatAnnouncement (spec phase5-step9-stat, ST-D10)', () => {
  it('AC-9.STU1 When every part is given, Then the label, the value with its unit, and the word with the delta are joined with ", "', () => {
    expect(composeStatAnnouncement(FRAME)).toBe('Frame time, 16.7 ms, Up +3 %');
  });

  it('AC-9.STU1 When there is no unit, Then the value stands alone', () => {
    expect(composeStatAnnouncement({ ...FRAME, unit: '' })).toBe('Frame time, 16.7, Up +3 %');
    expect(
      composeStatAnnouncement({
        label: 'Frame time',
        value: '16.7',
        trendWord: 'Up',
        delta: '+3 %',
      }),
    ).toBe('Frame time, 16.7, Up +3 %');
  });

  it('AC-9.STU1 When there is no trend word and no delta, Then the last part is the value', () => {
    expect(composeStatAnnouncement({ label: 'Frame time', value: '16.7', unit: 'ms' })).toBe(
      'Frame time, 16.7 ms',
    );
  });

  it('AC-9.STU1 When only the trend word or only the delta is given, Then the last part is that one alone', () => {
    expect(
      composeStatAnnouncement({
        label: 'Frame time',
        value: '16.7',
        unit: 'ms',
        trendWord: 'Down',
      }),
    ).toBe('Frame time, 16.7 ms, Down');
    expect(
      composeStatAnnouncement({ label: 'Frame time', value: '16.7', unit: 'ms', delta: '+1' }),
    ).toBe('Frame time, 16.7 ms, +1');
  });

  it('AC-9.STU1 When the value is blank, Then the empty label replaces the value and its unit', () => {
    expect(
      composeStatAnnouncement({
        label: 'Frame time',
        value: '',
        unit: 'ms',
        emptyLabel: 'No data',
      }),
    ).toBe('Frame time, No data');
    expect(
      composeStatAnnouncement({ label: 'Frame time', value: '   ', emptyLabel: 'No data' }),
    ).toBe('Frame time, No data');
  });

  it('AC-9.STU1 When the label is blank, Then that part is dropped', () => {
    expect(composeStatAnnouncement({ label: '  ', value: '16.7', unit: 'ms' })).toBe('16.7 ms');
    expect(composeStatAnnouncement({ value: '16.7', unit: 'ms' })).toBe('16.7 ms');
  });

  it('AC-9.STU1 When inputs have surrounding whitespace or are blank, Then they are trimmed and no ", ," or trailing separator appears', () => {
    const text = composeStatAnnouncement({
      label: '  Frame time ',
      value: ' 16.7 ',
      unit: ' ms ',
      trendWord: ' Up ',
      delta: ' +3 % ',
    });
    expect(text).toBe('Frame time, 16.7 ms, Up +3 %');
    for (const input of [
      FRAME,
      { ...FRAME, unit: ' ', delta: '' },
      { label: '', value: '', emptyLabel: ' ' },
      { label: 'A', value: 'B', trendWord: '', delta: '  ' },
    ]) {
      const result = composeStatAnnouncement(input);
      expect(result).not.toMatch(/, ,|,\s*$|^\s*,|\s{2,}/);
      expect(result).toBe(result.trim());
    }
    expect(composeStatAnnouncement({ label: '', value: '', emptyLabel: ' ' })).toBe('');
  });
});
