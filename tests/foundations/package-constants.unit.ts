import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Roadmap Step 4 (pre-existing packaging bug) and Step 5 (publish `./actions/au-button/constants`):
 * `dist/collection/foundations/constants/constants.generated.mjs` was not emitted, so every
 * `.../constants` sidecar that imports `COLOR` or `SIZE` could not be resolved from the tarball.
 * The resolution itself is checked on the real tarball by `scripts/check-package.mjs`.
 */
const root = resolve(import.meta.dirname, '../..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');
const manifest = JSON.parse(read('package.json')) as {
  exports: Record<string, { types?: string; import?: string }>;
  scripts: Record<string, string>;
};

describe('Given the published constants sidecars', () => {
  it('AC-2.1 When the exports are read, Then ./actions/au-button/constants is published beside the other sidecars', () => {
    expect(manifest.exports['./actions/au-button/constants']).toEqual({
      types: './dist/types/components/actions/au-button/au-button.constants.d.ts',
      import: './dist/collection/components/actions/au-button/au-button.constants.js',
    });
    expect(read('scripts/generate-component-exports.mjs')).toContain(
      "['actions/au-button/constants', 'au-button.constants']",
    );
  });

  it('AC-2.2 When the library is built, Then the generated foundation modules are copied into dist/collection and dist/types', () => {
    expect(manifest.scripts['build:lib']).toMatch(
      /stencil build && npm run package:collection:resolve && npm run package:foundations:copy && /,
    );
    const copy = read('scripts/copy-generated-foundations.mjs');
    for (const file of ['constants/constants.generated', 'tokens/tokens.generated'])
      expect(copy).toContain(`'${file}'`);
  });

  it('AC-2.3 When the toast constants are read, Then the variants come from the shared COLOR constants, not literals', () => {
    const source = read('src/components/feedback/internal/toast-constants.ts');
    expect(source).toContain("from '../../../foundations/constants'");
    expect(source).toMatch(/info:\s*COLOR\.info/);
    expect(source).not.toMatch(/info:\s*'info'/);
  });
});
