import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const componentDirectory = join(root, 'src/components/layout/au-divider');

/** Where `au-divider` may reach outside itself (spec A.1, criterion 6): only the warning helper. */
const ALLOWED_TARGETS = [join(root, 'src/shared/warn-once.ts')];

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
    const inside = withExtension(target).some(
      (candidate) =>
        candidate.startsWith(componentDirectory + sep) &&
        !isTestOrStory(relative(componentDirectory, candidate)),
    );
    const allowed = withExtension(target).some((candidate) => ALLOWED_TARGETS.includes(candidate));
    if (!inside && !allowed) problems.push(`${specifier} (${relative(root, target)})`);
  }
  return problems;
}

describe('Given the au-divider module graph (spec phase5-step6-divider-avatar, A.1 criterion 6)', () => {
  it('AC-6.DVU2 When the component source is read, Then it imports only Stencil, itself and the shared warn-once', () => {
    expect(existsSync(componentDirectory), 'src/components/layout/au-divider must exist').toBe(
      true,
    );
    const files = sourceFiles(componentDirectory);
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const file of files) {
      expect(violations(file, readFileSync(file, 'utf8')), relative(root, file)).toEqual([]);
    }
  });

  it('AC-6.DVU2 When the guard reads imports, Then it flags packages, other components, foundations and stories', () => {
    const file = join(componentDirectory, 'au-divider.tsx');
    const flagged = (source: string): string[] => violations(file, source);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import '../../primitives/au-icon';")).toHaveLength(1);
    expect(
      flagged("import { ICONS } from '../../../foundations/icons/icon.constants';"),
    ).toHaveLength(1);
    expect(flagged("import { COLOR } from '../../../foundations/constants';")).toHaveLength(1);
    expect(flagged("const load = () => import('./stories/x');")).toHaveLength(1);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(flagged("import type { DividerAlign } from './au-divider.types';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });
});
