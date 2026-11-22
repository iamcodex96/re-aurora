import { describe, expect, it } from 'vitest';
import { createLucideIconEntries, toLucideIconKey } from '../../scripts/lib/lucide-icon-names.mjs';

describe('Given Lucide icon name generation', () => {
  it('When kebab-case names are converted, Then stable TypeScript keys are generated', () => {
    expect(toLucideIconKey('house')).toBe('house');
    expect(toLucideIconKey('arrow-up-right')).toBe('arrowUpRight');
    expect(toLucideIconKey('3d-cube-sphere')).toBe('icon3dCubeSphere');
  });

  it('When numeric segments contain different boundaries, Then their keys remain distinct', () => {
    expect(toLucideIconKey('arrow-down-0-1')).toBe('arrowDown_0_1');
    expect(toLucideIconKey('arrow-down-01')).toBe('arrowDown_01');
    expect(toLucideIconKey('arrow-down-0-1')).not.toBe(toLucideIconKey('arrow-down-01'));

    const entries = createLucideIconEntries(['arrow-down-0-1', 'arrow-down-01']);
    expect(entries).toHaveLength(2);
    expect(new Set(entries.map(([key]) => key)).size).toBe(2);
  });

  it('When a collection is converted, Then its official slug values remain unchanged', () => {
    expect(createLucideIconEntries(['house', 'arrow-up-right'])).toEqual([
      ['arrowUpRight', 'arrow-up-right'],
      ['house', 'house'],
    ]);
  });

  it('When two slugs collide after key conversion, Then generation fails explicitly', () => {
    expect(() => createLucideIconEntries(['3d-cube-sphere', 'icon3d-cube-sphere'])).toThrow(
      /collide at property/,
    );
  });
});
