// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(__dirname, '../../..');

/** Module specifiers of `import`/`export ... from` and `import()` calls (comments are not scanned). */
const specifiers = (source: string): string[] =>
  [...source.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)].flatMap((match) =>
    match[1] === undefined ? [] : [match[1]],
  );

describe('Given the observers module', () => {
  it('AC-8.OB8 When its files are scanned, Then none imports rxjs or @re-code/flux', () => {
    const directory = join(root, 'src/shared/observers');
    const files = readdirSync(directory).filter((name) => /\.(ts|tsx|mts|mjs)$/.test(name));
    expect(files).toContain('index.ts');
    for (const file of files) {
      for (const specifier of specifiers(readFileSync(join(directory, file), 'utf8'))) {
        expect(specifier, file).not.toMatch(/^(rxjs|@re-code\/flux)(\/|$)/);
      }
    }
  });
});
