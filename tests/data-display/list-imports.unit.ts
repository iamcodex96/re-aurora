import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const listDirectory = join(root, 'src/components/data-display/au-list');
const itemDirectory = join(root, 'src/components/data-display/au-list-item');

/** Where the pair may reach outside its own directory: the link rules and the warning helper. */
const ALLOWED_TARGETS = [
  join(root, 'src/shared/navigation'),
  join(root, 'src/shared/warn-once.ts'),
];

/** Never allowed, even though they sit under allowed roots elsewhere. */
const FORBIDDEN_TARGETS = [
  join(root, 'src/foundations/icons'),
  join(root, 'src/foundations/constants'),
  join(root, 'src/components/primitives'),
];

const isTestOrStory = (path: string): boolean =>
  path.split(sep).some((part) => part === 'tests' || part === 'stories');

function sourceFiles(directory: string, base: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (isTestOrStory(relative(base, path))) continue;
    if (statSync(path).isDirectory()) files.push(...sourceFiles(path, base));
    else if (/\.(ts|tsx)$/.test(name)) files.push(path);
  }
  return files;
}

/** Every module specifier a file imports, re-exports or loads dynamically. */
function specifiersOf(source: string): string[] {
  const found: string[] = [];
  const patterns = [
    /\b(?:import|export)\s+(?:type\s+)?(?:[^'"`;]*?\sfrom\s+)?['"]([^'"]+)['"]/g,
    /\bimport\(\s*['"]([^'"]+)['"]\s*\)/g,
  ];
  for (const pattern of patterns) {
    for (const match of source.matchAll(pattern)) found.push(match[1] as string);
  }
  return found;
}

const withExtension = (path: string): string[] => [
  path,
  `${path}.ts`,
  `${path}.tsx`,
  join(path, 'index.ts'),
];

const within = (candidate: string, directory: string): boolean =>
  candidate === directory || candidate.startsWith(directory + sep);

/** The imports of `file` (inside `ownDirectory`) that the component is not allowed to make. */
function violations(file: string, source: string, ownDirectory: string): string[] {
  const problems: string[] = [];
  for (const specifier of specifiersOf(source)) {
    if (specifier === '@stencil/core') continue;
    if (!specifier.startsWith('.')) {
      problems.push(`${specifier} (a package import)`);
      continue;
    }
    const target = resolve(dirname(file), specifier);
    const candidates = withExtension(target);
    if (candidates.some((c) => FORBIDDEN_TARGETS.some((forbidden) => within(c, forbidden)))) {
      problems.push(`${specifier} (icons, foundations constants or a primitive)`);
      continue;
    }
    const inside = candidates.some(
      (c) => within(c, ownDirectory) && !isTestOrStory(relative(ownDirectory, c)),
    );
    const allowed = candidates.some((c) =>
      ALLOWED_TARGETS.some((entry) => within(c, entry) || c === entry),
    );
    if (!inside && !allowed) problems.push(`${specifier} (${relative(root, target)})`);
  }
  return problems;
}

describe('Given the au-list and au-list-item module graphs (spec phase5-step9-list, AC-9.LSU2)', () => {
  for (const [name, directory] of [
    ['au-list', listDirectory],
    ['au-list-item', itemDirectory],
  ] as const) {
    it(`AC-9.LSU2 When ${name} source is read, Then it imports only Stencil, itself, shared/navigation and warn-once`, () => {
      expect(existsSync(directory), `${name} must exist`).toBe(true);
      const files = sourceFiles(directory, directory);
      expect(files.length).toBeGreaterThanOrEqual(3);
      for (const file of files) {
        expect(
          violations(file, readFileSync(file, 'utf8'), directory),
          relative(root, file),
        ).toEqual([]);
      }
    });
  }

  it('AC-9.LSU2 When the guard reads imports, Then it flags the other component, icons, constants, au-icon and packages', () => {
    const file = join(itemDirectory, 'au-list-item.tsx');
    const flagged = (source: string): string[] => violations(file, source, itemDirectory);
    expect(flagged("import { AuList } from '../au-list';")).toHaveLength(1);
    expect(flagged("import { LIST_SIZE } from '../au-list/au-list.constants';")).toHaveLength(1);
    expect(flagged("import '../../primitives/au-icon';")).toHaveLength(1);
    expect(
      flagged("import { ICONS } from '../../../foundations/icons/icon.constants';"),
    ).toHaveLength(1);
    expect(flagged("import { SIZE } from '../../../foundations/constants';")).toHaveLength(1);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import { announce } from '../../../shared/live-announcer';")).toHaveLength(1);
    expect(flagged("const load = () => import('./stories/x');")).toHaveLength(1);
    expect(flagged("import { resolveLinkState } from '../../../shared/navigation';")).toEqual([]);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(
      flagged("import { hasInteractiveContent } from './internal/interactive-content';"),
    ).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });
});
