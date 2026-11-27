import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  checkStoryConvention,
  formatStoryConventionErrors,
} from '../../scripts/lib/story-convention.mjs';

/**
 * Story migration, phase 6: every component story file exports exactly
 * `Playground`, `Variants` and `Usage`. Foundations stories are exempt.
 */
const roots: string[] = [];
const fixture = (files: Record<string, string>): string => {
  const root = mkdtempSync(join(tmpdir(), 'aurora-story-convention-'));
  roots.push(root);
  for (const [path, source] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), source);
  }
  return root;
};
const stories = (...names: string[]): string =>
  `const meta = { title: 'X' };\nexport default meta;\n${names
    .map((name) => `export const ${name} = {};`)
    .join('\n')}\n`;
const component = 'src/components/actions/au-fixture/stories/au-fixture.stories.ts';

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('Given the component story convention check', () => {
  it('When a story file exports exactly Playground, Variants and Usage, Then it passes', () => {
    const root = fixture({ [component]: stories('Playground', 'Variants', 'Usage') });
    expect(checkStoryConvention(root)).toEqual([]);
  });

  it('When a story file exports an extra story, Then it fails naming the file and the extra story', () => {
    const root = fixture({ [component]: stories('Playground', 'Variants', 'Usage', 'Extra') });
    const errors = checkStoryConvention(root);
    expect(errors).toEqual([{ file: component, extra: ['Extra'], missing: [] }]);
    const message = formatStoryConventionErrors(errors);
    expect(message).toContain(component);
    expect(message).toContain('Extra');
    expect(message).toContain('docs/COMPONENT_CONVENTIONS.md');
    expect(message).toContain('Tests and stories');
  });

  it('When a story file is missing Usage, Then it fails naming the missing story', () => {
    const root = fixture({ [component]: stories('Playground', 'Variants') });
    expect(checkStoryConvention(root)).toEqual([
      { file: component, extra: [], missing: ['Usage'] },
    ]);
  });

  it('When a story is exported with the wrong casing, Then it is both extra and missing', () => {
    const root = fixture({ [component]: stories('Playground', 'Variants', 'usage') });
    expect(checkStoryConvention(root)).toEqual([
      { file: component, extra: ['usage'], missing: ['Usage'] },
    ]);
  });

  it('When stories are re-exported through an export list or declared as functions, Then they still count', () => {
    const root = fixture({
      [component]:
        'const a = {}; const b = {}; export default {};\nexport { a as Playground, b as Variants };\nexport function Usage() {}\nexport const Extra = {};\n',
    });
    expect(checkStoryConvention(root)).toEqual([
      { file: component, extra: ['Extra'], missing: [] },
    ]);
  });

  it('When a template literal contains export-looking text, Then it is not mistaken for a story', () => {
    const root = fixture({
      [component]: `${stories('Playground', 'Variants', 'Usage')}const sample = \`\nexport const Fake = 1;\n\`;\n`,
    });
    expect(checkStoryConvention(root)).toEqual([]);
  });

  it('When a type-only export is present, Then it is not treated as a story', () => {
    const root = fixture({
      [component]: `${stories('Playground', 'Variants', 'Usage')}export type Args = { a: string };\n`,
    });
    expect(checkStoryConvention(root)).toEqual([]);
  });

  it('When stories live under stories/Foundations, Then the folder is ignored', () => {
    const root = fixture({
      'stories/Foundations/Borders.stories.ts': stories('Widths', 'Styles'),
      [component]: stories('Playground', 'Variants', 'Usage'),
    });
    expect(checkStoryConvention(root)).toEqual([]);
  });

  it('When a component stories folder holds only a .gitkeep, Then it is ignored', () => {
    const root = fixture({ 'src/components/navigation/au-child/stories/.gitkeep': '' });
    expect(checkStoryConvention(root)).toEqual([]);
  });

  it('When a component has a story file with none of the three, Then it fails with all three missing', () => {
    const root = fixture({ [component]: stories('Default') });
    expect(checkStoryConvention(root)).toEqual([
      { file: component, extra: ['Default'], missing: ['Playground', 'Variants', 'Usage'] },
    ]);
  });
});
