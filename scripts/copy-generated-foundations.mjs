import { copyFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * Stencil transpiles only .ts/.tsx, so the generated `.mjs` modules (and their `.d.mts` declarations)
 * that `foundations/constants` and `foundations/tokens` re-export from are not emitted. Without them
 * every `.../constants` sidecar that imports `COLOR` cannot resolve from the tarball. Copy them
 * beside the transpiled index in `dist/collection` (runtime) and `dist/types` (declarations).
 * `scripts/check-package.mjs` follows these imports from every public module.
 */
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const modules = ['constants/constants.generated', 'tokens/tokens.generated'];

for (const module of modules) {
  for (const [extension, outputDirectory] of [
    ['.mjs', 'dist/collection'],
    ['.d.mts', 'dist/types'],
  ]) {
    const source = resolve(root, `src/foundations/${module}${extension}`);
    const target = resolve(root, `${outputDirectory}/foundations/${module}${extension}`);
    await mkdir(dirname(target), { recursive: true });
    await copyFile(source, target);
  }
}
console.log(`Copied ${modules.length * 2} generated foundation modules into dist/.`);
