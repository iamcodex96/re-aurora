// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '../../..');

/** Module specifiers of `import`/`export ... from` and `import()` calls (comments are not scanned). */
const specifiers = (source: string): string[] =>
  [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );

const components = [
  'src/components/navigation/au-toc/au-toc.tsx',
  'src/components/data-display/au-code-block/au-code-block.tsx',
  'src/components/navigation/au-navbar/au-navbar.tsx',
];

describe('Given the migrated components', () => {
  for (const path of components) {
    it(`AC-8.OB13 When ${path.split('/').pop()} is scanned, Then it builds no native observer and imports shared/observers`, () => {
      const source = readFileSync(join(root, path), 'utf8');
      const native = source.match(/new\s+(IntersectionObserver|ResizeObserver|MutationObserver)\b/);
      expect(native?.[0] ?? null).toBeNull();
      expect(specifiers(source).some((specifier) => /shared\/observers$/.test(specifier))).toBe(
        true,
      );
    });
  }
});
