// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { resolveScrollerLabel } from '../../src/components/data-display/au-table/internal/scroller-label';

describe('Given resolveScrollerLabel (spec phase5-step9-table, TB-D9)', () => {
  it('AC-9.TBU2 When a label is set, Then it wins and is trimmed', () => {
    expect(resolveScrollerLabel({ label: ' Résultats ', captionText: 'Runs' })).toBe('Résultats');
  });

  it('AC-9.TBU2 When there is no label, Then the caption text is used with its whitespace collapsed', () => {
    expect(resolveScrollerLabel({ captionText: '  Benchmark\n  results ' })).toBe(
      'Benchmark results',
    );
    expect(resolveScrollerLabel({ label: undefined, captionText: 'Runs' })).toBe('Runs');
  });

  it('AC-9.TBU2 When a blank label has a caption, Then the caption is used', () => {
    expect(resolveScrollerLabel({ label: '  ', captionText: 'Runs' })).toBe('Runs');
  });

  it('AC-9.TBU2 When the label and the caption are blank, Then the default is Table', () => {
    expect(resolveScrollerLabel({ label: '', captionText: '   ' })).toBe('Table');
    expect(resolveScrollerLabel({})).toBe('Table');
  });

  it('AC-9.TBU2 When an input is not a string, Then it is treated as blank', () => {
    expect(resolveScrollerLabel({ label: 3, captionText: 'Runs' } as never)).toBe('Runs');
    expect(resolveScrollerLabel({ label: null, captionText: {} } as never)).toBe('Table');
    expect(resolveScrollerLabel({ label: ['x'], captionText: 7 } as never)).toBe('Table');
  });
});
