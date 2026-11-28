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
// The mdi-to-Lucide data module (AC-8.MD6): a separate subpath, so that './icons' never loads it and it
// never loads the ICONS names object.
manifest.exports['./icons/mdi'] = {
  types: './dist/icons/foundations/icons/mdi-map.d.ts',
  import: './dist/icons/foundations/icons/mdi-map.js',
};
// The opt-in autoload (AC-8.IC11): the only module that imports Lucide's dynamic import map. './icons'
// never imports it.
manifest.exports['./icons/autoload'] = {
  types: './dist/icons/foundations/icons/autoload.d.ts',
  import: './dist/icons/foundations/icons/autoload.js',
};
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(
  'Generated one public icon entrypoint backed by the Lucide dynamic import map, the data-only ./icons/mdi entrypoint and the opt-in ./icons/autoload entrypoint.',
);
