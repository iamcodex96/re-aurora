import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Step 7 Part 5, task 17: the anchored-surface helpers move from `overlays/internal/` to
 * `src/shared/anchored/` (spec X2) with no behavior change.
 */
const root = resolve(import.meta.dirname, '..', '..', '..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');
const sourceFiles = (): string[] =>
  execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', 'src'], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\n')
    .filter((file) => /\.(ts|tsx|mts|mjs)$/.test(file) && existsSync(resolve(root, file)));
const HELPERS = ['popover-support', 'anchor-position', 'js-positioning'] as const;
const importsOf = (source: string): string[] =>
  [...source.matchAll(/(?:from\s*|import\s*\()\s*["']([^"']+)["']/g)].map((match) => match[1]!);

describe('Given the anchored helpers move (spec X2)', () => {
  it('AC-7.X1 When every import under src/ is scanned, Then no file imports overlays/internal/popover-support, anchor-position or js-positioning', () => {
    const offenders: string[] = [];
    for (const file of sourceFiles()) {
      for (const specifier of importsOf(read(file))) {
        const target = resolve(root, file, '..', specifier).replaceAll('\\', '/');
        if (HELPERS.some((helper) => target.endsWith(`/overlays/internal/${helper}`))) {
          offenders.push(`${file} -> ${specifier}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  it('AC-7.X1 When the helper files are listed, Then the three modules live in src/shared/anchored/ and are gone from overlays/internal/', () => {
    for (const helper of HELPERS) {
      expect(existsSync(resolve(root, `src/shared/anchored/${helper}.ts`))).toBe(true);
      expect(existsSync(resolve(root, `src/components/overlays/internal/${helper}.ts`))).toBe(
        false,
      );
    }
  });

  it('AC-7.X1 When au-popover (through its controller) and au-tooltip are read, Then they import the helpers from src/shared/anchored/', () => {
    const controller = importsOf(read('src/components/overlays/internal/popover-controller.ts'));
    const tooltip = importsOf(read('src/components/overlays/au-tooltip/au-tooltip.tsx'));
    for (const helper of ['popover-support', 'js-positioning']) {
      expect(tooltip).toContain(`../../../shared/anchored/${helper}`);
    }
    expect(controller).toEqual(
      expect.arrayContaining([
        '../../../shared/anchored/anchor-position',
        '../../../shared/anchored/js-positioning',
        '../../../shared/anchored/popover-support',
      ]),
    );
  });

  it('AC-7.X1 When au-combobox is read, Then it imports the positioning and detection helpers from src/shared/anchored/', () => {
    const combobox = importsOf(read('src/components/forms/au-combobox/au-combobox.tsx'));
    expect(combobox).toEqual(
      expect.arrayContaining([
        '../../../shared/anchored/js-positioning',
        '../../../shared/anchored/popover-support',
      ]),
    );
  });

  it('AC-7.X1 When _anchored.scss is looked up, Then it stays in overlays/internal/ (src/shared/ holds TypeScript only)', () => {
    expect(existsSync(resolve(root, 'src/components/overlays/internal/_anchored.scss'))).toBe(true);
    expect(existsSync(resolve(root, 'src/shared/anchored/_anchored.scss'))).toBe(false);
  });

  it('AC-7.X3 When src/domains/dependencies.json is read, Then it equals its content before Step 7 (every domain independent)', () => {
    const dependencies = JSON.parse(read('src/domains/dependencies.json')) as Record<
      string,
      string[]
    >;
    expect(dependencies).toEqual({
      actions: [],
      forms: [],
      layout: [],
      navigation: [],
      'data-display': [],
      feedback: [],
      overlays: [],
    });
  });
});
