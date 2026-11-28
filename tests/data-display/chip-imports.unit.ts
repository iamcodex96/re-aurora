import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const componentDirectory = join(root, 'src/components/data-display/au-chip');

/**
 * Where `au-chip` may reach outside itself (spec phase5-step6-chip, AC-6.CHU3): the warning helper,
 * the icon foundations and, since Step 8 (AC-8.FC2), the shared focus helper.
 */
const ALLOWED_TARGETS = [
  join(root, 'src/shared/warn-once.ts'),
  join(root, 'src/shared/focus') + sep,
  join(root, 'src/foundations/icons') + sep,
];

/** Never allowed: the generated constants (CH-D12), au-badge (CH-D1), the clipboard and the live announcer. */
const FORBIDDEN_TARGETS = [
  join(root, 'src/foundations/constants'),
  join(root, 'src/components/data-display/au-badge'),
  join(root, 'src/shared/clipboard'),
  join(root, 'src/shared/live-announcer'),
];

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
      candidates.some((candidate) =>
        FORBIDDEN_TARGETS.some(
          (forbidden) => candidate === forbidden || candidate.startsWith(forbidden + sep),
        ),
      )
    ) {
      problems.push(`${specifier} (a forbidden module)`);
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

describe('Given the au-chip module graph (spec phase5-step6-chip, CH-D14)', () => {
  it('AC-6.CHU3 When the component source is read, Then it imports only Stencil, itself, warn-once and the icon foundations, never au-badge, the generated constants, the clipboard or the live announcer', () => {
    expect(existsSync(componentDirectory), 'src/components/data-display/au-chip must exist').toBe(
      true,
    );
    const files = sourceFiles(componentDirectory);
    expect(files.length).toBeGreaterThanOrEqual(5);
    for (const file of files) {
      expect(violations(file, readFileSync(file, 'utf8')), relative(root, file)).toEqual([]);
    }
  });

  it('AC-6.CHU3 When the guard reads imports, Then it flags packages, au-badge, other components, the generated constants, the clipboard, the announcer and stories', () => {
    const file = join(componentDirectory, 'au-chip.tsx');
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
    expect(flagged("import '../au-badge';")).toHaveLength(1);
    expect(flagged("import { AuBadge } from '../au-badge/au-badge';")).toHaveLength(1);
    expect(flagged("import { copyText } from '../../../shared/clipboard/clipboard';")).toHaveLength(
      1,
    );
    expect(
      flagged("import { announce } from '../../../shared/live-announcer/announcer';"),
    ).toHaveLength(1);
    expect(flagged("import { isRemoveKey } from './internal/remove-key';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });
});
