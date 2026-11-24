import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const domainDirectory = join(root, 'src/components/data-display');
const componentDirectories = ['au-accordion', 'au-accordion-item'].map((name) =>
  join(domainDirectory, name),
);

/**
 * Where the accordion components may reach outside themselves (spec phase5-step6-accordion,
 * AC-6.ADU2): the domain-internal shared module, the warning helper and `dispatchItemUpdate`.
 */
const ALLOWED_TARGETS = [
  join(domainDirectory, 'internal/accordion.ts'),
  join(root, 'src/shared/warn-once.ts'),
  join(root, 'src/shared/roving-focus') + sep,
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

/** The imports of `file`, which belongs to `own`, that the component is not allowed to make. */
function violations(file: string, own: string, source: string): string[] {
  const problems: string[] = [];
  for (const specifier of specifiersOf(source)) {
    if (specifier === '@stencil/core') continue;
    if (!specifier.startsWith('.')) {
      problems.push(`${specifier} (a package import)`);
      continue;
    }
    const target = resolve(dirname(file), specifier);
    const candidates = withExtension(target);
    const inside = candidates.some(
      (candidate) => candidate.startsWith(own + sep) && !isTestOrStory(relative(own, candidate)),
    );
    const allowed = candidates.some((candidate) =>
      ALLOWED_TARGETS.some((entry) => candidate === entry || candidate.startsWith(entry)),
    );
    if (!inside && !allowed) problems.push(`${specifier} (${relative(root, target)})`);
  }
  return problems;
}

describe('Given the au-accordion module graph (spec phase5-step6-accordion, D12)', () => {
  it('AC-6.ADU2 When the component sources are read, Then each imports only Stencil, itself, the shared accordion module, warn-once and the roving-focus helper', () => {
    for (const directory of componentDirectories) {
      expect(existsSync(directory), `${relative(root, directory)} must exist`).toBe(true);
      const files = sourceFiles(directory, directory);
      expect(files.length, relative(root, directory)).toBeGreaterThanOrEqual(2);
      for (const file of files) {
        expect(
          violations(file, directory, readFileSync(file, 'utf8')),
          relative(root, file),
        ).toEqual([]);
      }
    }
    expect(existsSync(join(domainDirectory, 'internal/accordion.ts'))).toBe(true);
  });

  it('AC-6.ADU2 When the guard reads imports, Then it flags packages, the other component, icons, Flux and the other shared modules', () => {
    const own = join(domainDirectory, 'au-accordion');
    const file = join(own, 'au-accordion.tsx');
    const flagged = (source: string): string[] => violations(file, own, source);
    expect(flagged("import Prism from 'prismjs';")).toHaveLength(1);
    expect(flagged("import '../au-accordion-item/au-accordion-item';")).toHaveLength(1);
    expect(flagged("import { AuAccordionItem } from '../au-accordion-item';")).toHaveLength(1);
    expect(flagged("import '../../primitives/au-icon';")).toHaveLength(1);
    expect(
      flagged("import { ICONS } from '../../../foundations/icons/icon.constants';"),
    ).toHaveLength(1);
    expect(
      flagged("import { createFluxAnimation } from '../../../integrations/flux';"),
    ).toHaveLength(1);
    expect(flagged("import { copyText } from '../../../shared/clipboard/clipboard';")).toHaveLength(
      1,
    );
    expect(flagged("const load = () => import('./stories/x');")).toHaveLength(1);
    expect(flagged("import { warnOncePerDocument } from '../../../shared/warn-once';")).toEqual([]);
    expect(flagged("import { dispatchItemUpdate } from '../../../shared/roving-focus';")).toEqual(
      [],
    );
    expect(
      flagged("import { ITEM_UPDATE_EVENT } from '../../../shared/roving-focus/item-update';"),
    ).toEqual([]);
    expect(flagged("import { isAccordionMode } from '../internal/accordion';")).toEqual([]);
    expect(flagged("export type { AuToggleDetail } from '../internal/accordion';")).toEqual([]);
    expect(flagged("import { helper } from './au-accordion.constants';")).toEqual([]);
    expect(flagged("import { Component } from '@stencil/core';")).toEqual([]);

    const itemOwn = join(domainDirectory, 'au-accordion-item');
    const itemFile = join(itemOwn, 'au-accordion-item.tsx');
    expect(
      violations(
        itemFile,
        itemOwn,
        "import { ACCORDION_MODE } from '../au-accordion/au-accordion.constants';",
      ),
    ).toHaveLength(1);
  });
});
