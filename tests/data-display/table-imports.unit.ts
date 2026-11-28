import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const tableDirectory = join(root, 'src/components/data-display/au-table');

/** Where the component may reach outside its own directory: the observers and the warning helper. */
const ALLOWED_TARGETS = [join(root, 'src/shared/observers'), join(root, 'src/shared/warn-once.ts')];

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

describe('Given the au-table module graph (spec phase5-step9-table, AC-9.TBU4)', () => {
  it('AC-9.TBU4 When au-table source is read, Then it imports only Stencil, itself, shared/observers and warn-once', () => {
    expect(existsSync(tableDirectory), 'au-table must exist').toBe(true);
    const files = sourceFiles(tableDirectory, tableDirectory);
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      expect(
        violations(file, readFileSync(file, 'utf8'), tableDirectory),
        relative(root, file),
      ).toEqual([]);
    }
  });

  it('AC-9.TBU4 When the guard reads imports, Then it flags icons, constants, au-icon, other components, Flux and packages', () => {
    const file = join(tableDirectory, 'au-table.tsx');
    const flagged = (source: string): string[] => violations(file, source, tableDirectory);
    expect(flagged("import '../../primitives/au-icon';")).toHaveLength(1);
    expect(
      flagged("import { ICONS } from '../../../foundations/icons/icon.constants';"),
    ).toHaveLength(1);
    expect(flagged("import { SIZE } from '../../../foundations/constants';")).toHaveLength(1);
    expect(flagged("import { AuList } from '../au-list';")).toHaveLength(1);
    expect(flagged("import { signal } from '@re-code/flux/core';")).toHaveLength(1);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import { announce } from '../../../shared/live-announcer';")).toHaveLength(1);
    expect(flagged("const load = () => import('./stories/x');")).toHaveLength(1);
    expect(flagged("import { observeSize } from '../../../shared/observers';")).toEqual([]);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(flagged("import { nextSort } from './internal/sort';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });
});
