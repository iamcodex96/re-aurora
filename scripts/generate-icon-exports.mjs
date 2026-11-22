import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifestPath = resolve(root, 'package.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.exports ??= {};
for (const key of Object.keys(manifest.exports)) {
  if (key.startsWith('./icons/')) delete manifest.exports[key];
}
manifest.exports['./icons'] = {
  types: './dist/icons/index.d.ts',
  import: './dist/icons/index.js',
};
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log('Generated one public icon entrypoint backed by the Lucide dynamic import map.');
