import { describe, expect, it } from 'vitest';
import { normalizeToastOptions } from '../../src/components/feedback/internal/toast-options';

function valid(options: Parameters<typeof normalizeToastOptions>[0]) {
  const result = normalizeToastOptions(options);
  if (!result.valid)
    throw new Error(`Expected a valid result, got: ${result.warnings.join(' | ')}`);
  return result;
}

describe('Given normalizeToastOptions', () => {
  it('AC-4.Q2 When called with only a message, Then it returns the info defaults', () => {
    const result = valid({ message: 'm' });

    expect(result.variant).toBe('info');
    expect(result.duration).toBe(6000);
    expect(result.live).toBe('polite');
    expect(result.announcement).toBe('m');
    expect(result.action).toBeUndefined();
    expect(result.warnings).toEqual([]);
  });

  it('AC-4.Q2 When the variant is danger, Then the duration is 0 and the live mode is assertive', () => {
    const result = valid({ message: 'm', variant: 'danger' });

    expect(result.variant).toBe('danger');
    expect(result.duration).toBe(0);
    expect(result.live).toBe('assertive');
  });

  it("AC-4.Q2 When the variant is 'bogus', Then it is info", () => {
    expect(valid({ message: 'm', variant: 'bogus' as never }).variant).toBe('info');
  });

  it('AC-4.Q2 When live is assertive on success, Then it stays assertive', () => {
    const result = valid({ message: 'm', variant: 'success', live: 'assertive' });
    expect(result.live).toBe('assertive');
  });

  it("AC-4.Q2 When live is 'off', Then the variant default applies", () => {
    expect(valid({ message: 'm', live: 'off' as never }).live).toBe('polite');
    expect(valid({ message: 'm', variant: 'danger', live: 'off' as never }).live).toBe('assertive');
  });

  it('AC-4.Q3 When duration is 0, 2500, -1, NaN, Infinity or a string, Then the effective duration follows R6', () => {
    const cases: Array<[unknown, number]> = [
      [0, 0],
      [2500, 2500],
      [-1, 6000],
      [Number.NaN, 6000],
      [Number.POSITIVE_INFINITY, 6000],
      ['5000', 6000],
    ];
    for (const [duration, expected] of cases) {
      expect(valid({ message: 'm', duration: duration as number }).duration, String(duration)).toBe(
        expected,
      );
    }
  });

  it('AC-4.Q3 When an invalid duration is given to a danger toast, Then it falls back to 0', () => {
    expect(valid({ message: 'm', variant: 'danger', duration: -5 }).duration).toBe(0);
  });

  it('AC-4.Q3 When the toast has an action, Then the duration is 0 whatever duration says', () => {
    const result = valid({ message: 'm', duration: 3000, action: { label: 'Undo' } });
    expect(result.duration).toBe(0);
    expect(result.action?.label).toBe('Undo');
  });

  it('AC-4.Q3 When the action label is whitespace, Then the action is dropped with one warning naming action', () => {
    const result = valid({ message: 'm', duration: 3000, action: { label: '   ' } });

    expect(result.action).toBeUndefined();
    expect(result.duration).toBe(3000);
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain('action');
  });

  it("AC-4.Q4 When the title is 'Saved' and the message 'File stored', Then the announcement is 'Saved. File stored'", () => {
    expect(valid({ title: 'Saved', message: 'File stored' }).announcement).toBe(
      'Saved. File stored',
    );
  });

  it("AC-4.Q4 When the title ends with '!', '?', ':' or '.', Then it is joined with a single space", () => {
    for (const mark of ['!', '?', ':', '.']) {
      expect(valid({ title: `Saved${mark}`, message: 'File stored' }).announcement).toBe(
        `Saved${mark} File stored`,
      );
    }
  });

  it('AC-4.Q4 When only a title is given, Then the announcement is the title alone', () => {
    expect(valid({ title: ' Saved ', message: '  ' }).announcement).toBe('Saved');
  });

  it("AC-4.Q4 When announce is '  Custom  ', Then the announcement is 'Custom'", () => {
    expect(valid({ title: 'T', message: 'M', announce: '  Custom  ' }).announcement).toBe('Custom');
  });

  it('AC-4.Q4 When announce is whitespace, Then the default announcement is used', () => {
    expect(valid({ message: 'M', announce: '   ' }).announcement).toBe('M');
  });

  it('AC-4.Q4 When the message and the title are both empty or whitespace, Then the result is invalid with one warning naming showToast', () => {
    for (const options of [{ message: '' }, { message: '  ', title: ' ' }]) {
      const result = normalizeToastOptions(options);
      expect(result.valid).toBe(false);
      expect(result.warnings).toHaveLength(1);
      expect(result.warnings[0]).toContain('showToast');
    }
  });
});
