// @vitest-environment node
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lucideDynamicIconImports } from '@lucide/icons/dynamic';
import { describe, expect, it } from 'vitest';
import { ICONS } from '../../src/foundations/icons/icon.constants';

/**
 * Spec: docs/specs/phase5-step8-foundations.md, section 8 (IC-D1, IC-D2, IC-D4). Icon resolution has no
 * global name list: components use literals typed `BuiltInIconName`, and Aurora ships a 12-entry map of
 * core icon importers.
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const componentsRoot = join(root, 'src/components');
const lucideRoot = join(root, 'node_modules/@lucide/icons');

const isTestOrStory = (path: string): boolean =>
  path.split(sep).some((part) => part === 'tests' || part === 'stories');

/** Component sources that ship: no tests, stories or generated declarations. */
function sourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (isTestOrStory(relative(componentsRoot, path))) continue;
    if (statSync(path).isDirectory()) files.push(...sourceFiles(path));
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith('.d.ts')) files.push(path);
  }
  return files;
}

const files = sourceFiles(componentsRoot);
const sources = new Map(files.map((file) => [file, readFileSync(file, 'utf8')]));

const KEY_PATTERN = /^\s*(?:'([a-z0-9-]+)'|([a-z0-9]+))\s*:\s*\(\)\s*=>\s*import\('([^']+)'\)/gm;
const readCoreSource = (): string =>
  readFileSync(join(componentsRoot, 'primitives/au-icon/core-icons.ts'), 'utf8');
const coreKeys = (): string[] =>
  [...readCoreSource().matchAll(KEY_PATTERN)].map((match) => match[1] ?? match[2] ?? '').sort();

/** Literals are written `'slug' satisfies BuiltInIconName`, or as a static `icon="slug"` attribute. */
const componentLiterals = (): string[] =>
  [
    ...new Set(
      [...sources.values()].flatMap((source) => [
        ...[
          ...source.matchAll(/(['"])([a-z0-9]+(?:-[a-z0-9]+)*)\1\s+satisfies\s+BuiltInIconName\b/g),
        ].map((match) => match[2] ?? ''),
        ...[...source.matchAll(/<au-icon\b[^>]*\sicon="([a-z0-9-]+)"/g)].map(
          (match) => match[1] ?? '',
        ),
      ]),
    ),
  ].sort();

describe('AC-8.IC6 Given core-icons.ts and the icon literals in src/components', () => {
  it('AC-8.IC6 When the key set and the literal set are compared, Then they are equal', () => {
    const keys = coreKeys();
    expect(componentLiterals().length).toBeGreaterThan(0);
    expect(keys).toEqual(componentLiterals());
    expect(keys).toHaveLength(12);
  });

  it('AC-8.IC6 When AVATAR_DEFAULT_ICON is read, Then it is part of the literal set', () => {
    expect(componentLiterals()).toContain('user-round');
  });

  it('AC-8.IC6 When each key is checked, Then it is canonical (as in AC-8.MD2)', () => {
    const keys = coreKeys();
    const builtIn = new Set<string>(Object.values(ICONS.outline));
    expect(keys.length).toBeGreaterThan(0);
    expect(keys.filter((key) => !builtIn.has(key))).toEqual([]);
    expect(keys.filter((key) => !(key in lucideDynamicIconImports))).toEqual([]);
    expect(
      keys.filter((key) => !existsSync(join(lucideRoot, 'dist/esm/icons', `${key}.mjs`))),
    ).toEqual([]);
  });

  it('AC-8.IC6 When a key is imported, Then it is the per-icon module of the same slug', () => {
    const imports = [...readCoreSource().matchAll(KEY_PATTERN)];
    expect(imports.length).toBeGreaterThan(0);
    expect(
      imports
        .filter((match) => `@lucide/icons/icons/${match[1] ?? match[2]}` !== match[3])
        .map((match) => match[0].trim()),
    ).toEqual([]);
  });
});

describe('AC-8.IC8 Given the files under src/components', () => {
  const runtimeImports = (source: string): string[] =>
    [...source.matchAll(/^\s*import\s+(?!type\b)([^;]*?)\s+from\s+['"]([^'"]+)['"]/gms)].map(
      (match) => `${match[1]} from ${match[2]}`,
    );

  it('AC-8.IC8 When they are scanned, Then none has a runtime import of ICONS, normalizeIconName, isBuiltInIconName or icon.constants.generated', () => {
    const offenders: string[] = [];
    for (const [file, source] of sources) {
      for (const statement of runtimeImports(source)) {
        const names = statement.slice(0, statement.lastIndexOf(' from '));
        const specifier = statement.slice(statement.lastIndexOf(' from ') + 6);
        const value = names.replace(/\btype\s+\w+/g, '');
        if (
          /\b(ICONS|normalizeIconName|isBuiltInIconName)\b/.test(value) ||
          /icon\.constants\.generated/.test(specifier)
        )
          offenders.push(`${relative(root, file)}: ${statement}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('AC-8.IC8 When icon-loader.ts is read, Then it does not import @lucide/icons/dynamic (only the autoload module does)', () => {
    const loader = readFileSync(join(componentsRoot, 'primitives/au-icon/icon-loader.ts'), 'utf8');
    expect(loader).not.toMatch(/@lucide\/icons\/dynamic/);
    const autoload = readFileSync(join(root, 'src/foundations/icons/autoload.ts'), 'utf8');
    expect(autoload).toMatch(/@lucide\/icons\/dynamic/);
  });
});
