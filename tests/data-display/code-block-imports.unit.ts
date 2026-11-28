import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const componentDirectory = join(root, 'src/components/data-display/au-code-block');

/** Where `au-code-block` may reach (spec section 1, admission criterion 6). */
const ALLOWED_TARGETS = [
  join(root, 'src/shared/clipboard') + sep,
  join(root, 'src/shared/live-announcer') + sep,
  join(root, 'src/shared/observers') + sep,
  join(root, 'src/shared/warn-once.ts'),
  join(root, 'src/foundations/icons') + sep,
];

const HIGHLIGHTERS = ['prismjs', 'shiki', 'highlight.js', 'refractor', 'lowlight'];

function sourceFiles(directory: string, skip: (path: string) => boolean): string[] {
  const files: string[] = [];
  for (const name of readdirSync(directory)) {
    const path = join(directory, name);
    if (skip(path)) continue;
    if (statSync(path).isDirectory()) files.push(...sourceFiles(path, skip));
    else if (/\.(ts|tsx)$/.test(name)) files.push(path);
  }
  return files;
}

/** Every module specifier a file imports, re-exports or loads dynamically. */
export function specifiersOf(source: string): string[] {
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

const withExtension = (path: string): string[] => [path, `${path}.ts`, join(path, 'index.ts')];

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
    const allowed = withExtension(target).some((candidate) =>
      ALLOWED_TARGETS.some((entry) => candidate === entry || candidate.startsWith(entry)),
    );
    if (!inside && !allowed) problems.push(`${specifier} (${relative(root, target)})`);
  }
  return problems;
}

const isTestOrStory = (path: string): boolean =>
  path.split(sep).some((part) => part === 'tests' || part === 'stories');

describe('Given the au-code-block module graph (spec phase5-step6-code-block, admission criterion 6)', () => {
  it('AC-6.CBU7 When the component source is read, Then it imports only Stencil, itself, the shared clipboard, announcer, observers and warn-once, and icons', () => {
    const files = sourceFiles(componentDirectory, isTestOrStory);
    expect(files.length).toBeGreaterThan(5);
    for (const file of files) {
      expect(violations(file, readFileSync(file, 'utf8')), relative(root, file)).toEqual([]);
    }
  });

  it('AC-6.CBU7 When the guard reads imports, Then it flags package, sibling-component and stories imports', () => {
    const file = join(componentDirectory, 'au-code-block.tsx');
    const flagged = (source: string): string[] => violations(file, source);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import 'shiki';")).toHaveLength(1);
    expect(flagged("export * from '../../actions/au-button/au-button';")).toHaveLength(1);
    expect(flagged("const load = () => import('./stories/demo-highlighter');")).toHaveLength(1);
    expect(flagged("import { copyText } from '../../../shared/clipboard/clipboard';")).toEqual([]);
    expect(flagged("import { announce } from '../../../shared/live-announcer';")).toEqual([]);
    expect(flagged("import { observeSize } from '../../../shared/observers';")).toEqual([]);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(flagged("import { ICONS } from '../../../foundations/icons/icon.constants';")).toEqual(
      [],
    );
    expect(flagged("import type { CodeToken } from './au-code-block.types';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);
  });

  it('AC-6.CBU7 When package.json is read, Then no highlighter library is a dependency', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as Record<
      string,
      Record<string, string> | undefined
    >;
    for (const field of ['dependencies', 'peerDependencies', 'optionalDependencies']) {
      const names = Object.keys(manifest[field] ?? {});
      for (const name of names) {
        expect(
          HIGHLIGHTERS.includes(name) || name.startsWith('@shikijs/'),
          `${field}: ${name}`,
        ).toBe(false);
      }
    }
  });

  it('AC-6.CBU7 When the source under src is read, Then no file outside a stories directory imports from stories', () => {
    const files = sourceFiles(join(root, 'src'), (path) =>
      path.split(sep).some((part) => part === 'stories'),
    );
    expect(files.length).toBeGreaterThan(50);
    const offenders: string[] = [];
    for (const file of files) {
      for (const specifier of specifiersOf(readFileSync(file, 'utf8'))) {
        if (!specifier.startsWith('.')) continue;
        const target = resolve(dirname(file), specifier);
        if (relative(root, target).split(sep).includes('stories')) {
          offenders.push(`${relative(root, file)} -> ${specifier}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
