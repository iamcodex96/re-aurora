import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const componentDirectory = join(root, 'src/components/data-display/au-avatar');

/** Where `au-avatar` may reach outside itself (spec B.1, criterion 6): the warning helper and the icon foundations. */
const ALLOWED_TARGETS = [
  join(root, 'src/shared/warn-once.ts'),
  join(root, 'src/foundations/icons') + sep,
];

/** Never allowed: the generated `COLOR` / `SIZE` constants (AV-D6, the Step 4 packaging bug). */
const FORBIDDEN_TARGET = join(root, 'src/foundations/constants');

const isTestOrStory = (path: string): boolean =>
  path.split(sep).some((part) => part === 'tests' || part === 'stories');

function sourceFiles(directory: string): string[] {
  const files: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (isTestOrStory(relative(componentDirectory, path))) continue;
    if (statSync(path).isDirectory()) files.push(...sourceFiles(path));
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

/** The imports of `file` that the component is not allowed to make. */
function violations(file: string, source: string): string[] {
  const problems: string[] = [];
  for (const specifier of specifiersOf(source)) {
    if (specifier === '@stencil/core') continue;
    if (!specifier.startsWith('.')) {
      problems.push(`${specifier} (a package import)`);
      continue;
    }
    const target = resolve(dirname(file), specifier);
    const candidates = withExtension(target);
    if (
      candidates.some(
        (candidate) =>
          candidate === FORBIDDEN_TARGET || candidate.startsWith(FORBIDDEN_TARGET + sep),
      )
    ) {
      problems.push(`${specifier} (the generated foundations constants)`);
      continue;
    }
    const inside = candidates.some(
      (candidate) =>
        candidate.startsWith(componentDirectory + sep) &&
        !isTestOrStory(relative(componentDirectory, candidate)),
    );
    const allowed = candidates.some((candidate) =>
      ALLOWED_TARGETS.some((entry) => candidate === entry || candidate.startsWith(entry)),
    );
    if (!inside && !allowed) problems.push(`${specifier} (${relative(root, target)})`);
  }
  return problems;
}

describe('Given the au-avatar module graph (spec phase5-step6-divider-avatar, B.1 criterion 6)', () => {
  it('AC-6.AVU4 When the component source is read, Then it imports only Stencil, itself, warn-once and the icon foundations, never the generated constants', () => {
    expect(existsSync(componentDirectory), 'src/components/data-display/au-avatar must exist').toBe(
      true,
    );
    const files = sourceFiles(componentDirectory);
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      expect(violations(file, readFileSync(file, 'utf8')), relative(root, file)).toEqual([]);
    }
  });

  it('AC-6.AVU4 When the guard reads imports, Then it flags packages, other components, the generated constants and stories', () => {
    const file = join(componentDirectory, 'au-avatar.tsx');
    const flagged = (source: string): string[] => violations(file, source);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import '../../primitives/au-icon';")).toHaveLength(1);
    expect(flagged("import { SIZE } from '../../../foundations/constants';")).toHaveLength(1);
    expect(
      flagged("import { resolveSize } from '../../../foundations/constants/resolve-size';"),
    ).toHaveLength(1);
    expect(flagged("const load = () => import('./stories/x');")).toHaveLength(1);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(flagged("import { ICONS } from '../../../foundations/icons/icon.constants';")).toEqual(
      [],
    );
    expect(flagged("import { deriveInitials } from './internal/initials';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });
});
