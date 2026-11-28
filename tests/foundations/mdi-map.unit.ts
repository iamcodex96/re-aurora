// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { lucideDynamicIconImports } from '@lucide/icons/dynamic';
import { describe, expect, it } from 'vitest';
import { ICONS } from '../../src/foundations/icons/icon.constants';
import { isValidIconIdentifier } from '../../src/foundations/icons/icon-registry';
import { MDI_TO_LUCIDE, mdiToLucide } from '../../src/foundations/icons/mdi-map';

/**
 * Spec: docs/specs/phase5-step8-foundations.md, section 7 (MD-D1 to MD-D4). The 70 `mdi-*` names that
 * the docs app uses, mapped to canonical Lucide modules (`github` is the consumer-registered
 * `custom:github`, because Lucide has no brand icons).
 */
const MDI_NAMES = [
  'access-point-network',
  'arrow-down',
  'arrow-down-bold-box-outline',
  'arrow-down-right',
  'arrow-left',
  'arrow-right',
  'arrow-right-bold',
  'arrow-up-right',
  'asterisk',
  'atom-variant',
  'book-open-page-variant-outline',
  'broom',
  'canvas',
  'chart-bell-curve',
  'chart-bell-curve-cumulative',
  'chart-box-outline',
  'chart-line-variant',
  'chart-timeline-variant',
  'chart-timeline-variant-shimmer',
  'check',
  'check-circle-outline',
  'chevron-down',
  'chevron-right',
  'circle',
  'circle-outline',
  'close',
  'code-braces',
  'console',
  'console-line',
  'content-copy',
  'delete-sweep-outline',
  'download-outline',
  'flask-outline',
  'function-variant',
  'gesture-tap',
  'github',
  'hexagon-outline',
  'information-outline',
  'laptop',
  'lightning-bolt',
  'loading',
  'magnify',
  'menu',
  'motion-play-outline',
  'numeric',
  'open-in-new',
  'pause',
  'play',
  'play-circle-outline',
  'refresh',
  'repeat',
  'replay',
  'restart',
  'restore',
  'shape-outline',
  'shimmer',
  'source-branch',
  'spring',
  'stop',
  'swap-horizontal',
  'target',
  'timeline-clock-outline',
  'timeline-text-outline',
  'triangle-outline',
  'tune',
  'tune-variant',
  'vector-curve',
  'vector-link',
  'vector-polyline',
  'waveform',
];

const lucideRoot = resolve(__dirname, '../../node_modules/@lucide/icons');
const builtIn = new Set<string>(Object.values(ICONS.outline));
const entries = Object.entries(MDI_TO_LUCIDE);

describe('AC-8.MD1 Given MDI_TO_LUCIDE', () => {
  it('AC-8.MD1 When its keys are sorted, Then they equal the 70 names of the table', () => {
    expect(MDI_NAMES).toHaveLength(70);
    expect(Object.keys(MDI_TO_LUCIDE).sort()).toEqual(MDI_NAMES);
  });

  it('AC-8.MD1 When the record is inspected, Then it is frozen', () => {
    expect(Object.isFrozen(MDI_TO_LUCIDE)).toBe(true);
    expect(() => {
      (MDI_TO_LUCIDE as Record<string, string>)['play'] = 'pause';
    }).toThrow(TypeError);
  });
});

describe('AC-8.MD2 Given each target that does not start with custom:', () => {
  const targets = entries.filter(([, target]) => !target.startsWith('custom:'));

  it('AC-8.MD2 When it is checked, Then it is a value of ICONS.outline', () => {
    expect(targets.filter(([, target]) => !builtIn.has(target)).map(([name]) => name)).toEqual([]);
  });

  it('AC-8.MD2 When it is checked, Then it is a key of lucideDynamicIconImports', () => {
    expect(
      targets.filter(([, target]) => !(target in lucideDynamicIconImports)).map(([name]) => name),
    ).toEqual([]);
  });

  it('AC-8.MD2 When it is checked, Then it has its own Lucide module file (not a deprecated alias)', () => {
    expect(
      targets
        .filter(([, target]) => !existsSync(resolve(lucideRoot, 'dist/esm/icons', `${target}.mjs`)))
        .map(([name, target]) => `${name} -> ${target}`),
    ).toEqual([]);
  });
});

describe('AC-8.MD3 Given the targets that start with custom:', () => {
  it('AC-8.MD3 When they are collected, Then the only one is github, and it is a valid identifier', () => {
    const custom = entries.filter(([, target]) => target.startsWith('custom:'));
    expect(custom).toEqual([['github', 'custom:github']]);
    expect(MDI_TO_LUCIDE.github).toBe('custom:github');
    expect(isValidIconIdentifier(MDI_TO_LUCIDE.github)).toBe(true);
  });
});

describe('AC-8.MD4 Given mdiToLucide', () => {
  it('AC-8.MD4 When the name has the mdi- prefix or surrounding spaces, Then the target is returned', () => {
    expect(mdiToLucide('mdi-play')).toBe('play');
    expect(mdiToLucide(' play ')).toBe('play');
    expect(mdiToLucide('  mdi-play\n')).toBe('play');
    expect(mdiToLucide('mdi-content-copy')).toBe('copy');
    expect(mdiToLucide('mdi-github')).toBe('custom:github');
  });

  it('AC-8.MD4 When the name is unknown, empty or not a string, Then it returns undefined', () => {
    expect(mdiToLucide('mdi-unknown')).toBeUndefined();
    expect(mdiToLucide('')).toBeUndefined();
    expect(mdiToLucide(42)).toBeUndefined();
    expect(mdiToLucide(undefined)).toBeUndefined();
  });

  it('AC-8.MD4 When the name is an inherited property or has a second prefix, Then it returns undefined', () => {
    expect(mdiToLucide('constructor')).toBeUndefined();
    expect(mdiToLucide('mdi-toString')).toBeUndefined();
    expect(mdiToLucide('__proto__')).toBeUndefined();
    expect(mdiToLucide('mdi-mdi-play')).toBeUndefined();
  });
});

describe('AC-8.MD5 Given mdi-map.ts', () => {
  it('AC-8.MD5 When it is scanned, Then it has no runtime import statement', () => {
    const source = readFileSync(
      resolve(__dirname, '../../src/foundations/icons/mdi-map.ts'),
      'utf8',
    );
    const imports = source.match(/^\s*import\b[^\n]*/gm) ?? [];
    expect(imports.filter((line) => !/^\s*import\s+type\b/.test(line))).toEqual([]);
    expect(source).not.toMatch(/\bimport\s*\(/);
    expect(source).not.toMatch(/\brequire\s*\(/);
  });
});
