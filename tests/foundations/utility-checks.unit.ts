import { readFile } from 'node:fs/promises';
import { compileString } from 'sass';
import { describe, expect, it } from 'vitest';
import {
  UTILITY_BUDGETS,
  checkLayerSplit,
  extractClassSelectors,
  findBudgetOverruns,
  compareClassSnapshot,
} from '../../scripts/lib/utility-checks.mjs';

/**
 * Spec: docs/specs/phase5-step8-foundations.md, section 9 (UT-D3 to UT-D6). The pure functions behind
 * `scripts/check-styles.mjs` (layer split and class-name snapshot) and `scripts/check-utility-size.mjs`.
 */
describe('Given the utility layer split (AC-8.UT5)', () => {
  const base = ':root {\n  --a: 1;\n}\n\n.p-1 {\n  padding: 1px;\n}\n';
  const responsive = '@media (min-width: 576px) {\n  .p-sm-1 {\n    padding: 1px;\n  }\n}\n';

  it('AC-8.UT5 Given base followed by responsive joined by one newline, When the split is checked, Then there is no problem', () => {
    expect(checkLayerSplit(`${base}\n${responsive}`, base, responsive)).toEqual([]);
    expect(checkLayerSplit(`${base}${responsive}`, base, responsive)).toEqual([]);
  });

  it('AC-8.UT5 Given a full file that is not base plus responsive, When the split is checked, Then the problem names it', () => {
    const problems = checkLayerSplit(`${base}\n\n\n${responsive}`, base, responsive);

    expect(problems.join('\n')).toMatch(/equal base\.css followed by responsive\.css/);
  });

  it('AC-8.UT5 Given a base with an @media block or a responsive rule outside @media, When the split is checked, Then each is a problem', () => {
    const withMedia = checkLayerSplit(`${responsive}\n${responsive}`, responsive, responsive);
    const outside = checkLayerSplit(`${base}\n${base}`, base, base);

    expect(withMedia.join('\n')).toMatch(/base\.css must contain no @media/);
    expect(outside.join('\n')).toMatch(
      /every rule in dist\/utilities\/responsive\.css must be inside an @media/,
    );
  });
});

describe('Given the utility class-name snapshot (AC-8.UT6)', () => {
  it('AC-8.UT6 Given selectors, declarations and escapes, When class selectors are extracted, Then only class names of selectors are returned, sorted and unique', () => {
    const css = [
      ':root { --x: 0.5rem; }',
      '.b, .a:hover { margin: 0.5rem; }',
      '@media (min-width: 40rem) { .a { width: 1.5px; } .w-1\\/2 { width: 50%; } }',
    ].join('\n');

    expect(extractClassSelectors(css)).toEqual(['a', 'b', 'w-1\\/2']);
  });

  it('AC-8.UT6 Given a snapshot that lists a class the stylesheet lost, When they are compared, Then the removed class is named', () => {
    expect(compareClassSnapshot(['a', 'b'], 'a\nb\nc\n')).toEqual({ removed: ['c'], added: [] });
    expect(compareClassSnapshot(['a', 'b', 'd'], 'a\nb\n')).toEqual({ removed: [], added: ['d'] });
    expect(compareClassSnapshot(['a'], 'a\n')).toEqual({ removed: [], added: [] });
  });

  it('AC-8.UT6 Given the committed snapshot, When it is read, Then it is sorted and unique, and holds the documented class names', async () => {
    const lines = (await readFile('tests/foundations/utility-classes.snapshot.txt', 'utf8'))
      .trimEnd()
      .split('\n');

    expect(lines).toEqual([...new Set(lines)].sort());
    for (const name of ['p-1', 'd-flex', 'p-md-6', 'col-md-6', 'border-md-top-0', 'rounded-lg']) {
      expect(lines).toContain(name);
    }
  });
});

describe('Given the utility size budgets (AC-8.UT7)', () => {
  it('AC-8.UT7 Given the reviewed budgets, When they are read, Then they are the UT-D6 values', () => {
    expect(UTILITY_BUDGETS).toEqual({
      'utilities.css': 36_500,
      'utilities/base.css': 7_500,
      'utilities/responsive.css': 29_500,
    });
  });

  it('AC-8.UT7 Given a budget of 1 B, When the sizes are checked, Then every file over it is reported with its size and budget', () => {
    const overruns = findBudgetOverruns(
      { 'utilities.css': 36_051, 'utilities/base.css': 5_000 },
      {
        'utilities.css': 1,
        'utilities/base.css': 7_500,
      },
    );

    expect(overruns).toEqual([{ file: 'utilities.css', size: 36_051, budget: 1 }]);
    expect(findBudgetOverruns({ 'utilities.css': 36_500 }, { 'utilities.css': 36_500 })).toEqual(
      [],
    );
  });
});

describe('Given the public Sass entry of the utilities (AC-8.UT8)', () => {
  it('AC-8.UT8 Given src/scss/utilities, When it is used as a module, Then generate-utilities is available', () => {
    const result = compileString(
      `
        @use "src/scss/utilities" as utilities;
        @include utilities.generate-utilities($families: (flex), $breakpoints: ());
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('.d-flex');
    expect(result.css).not.toContain('@media');
  });

  it('AC-8.UT8 Given package.json, When the exports are read, Then the layers and the Sass entry resolve to their dist files and utilities.css is unchanged', async () => {
    const manifest = JSON.parse(await readFile('package.json', 'utf8')) as {
      exports: Record<string, unknown>;
    };

    expect(manifest.exports['./utilities.css']).toBe('./dist/utilities.css');
    expect(manifest.exports['./utilities/base.css']).toBe('./dist/utilities/base.css');
    expect(manifest.exports['./utilities/responsive.css']).toBe('./dist/utilities/responsive.css');
    expect(manifest.exports['./scss/utilities']).toEqual({
      sass: './dist/scss/utilities/_index.scss',
    });
  });
});
