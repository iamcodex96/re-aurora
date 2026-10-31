import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const iconSource = resolve(root, 'src/foundations/icons/lucide');
const iconFiles = (await readdir(iconSource, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.ts') && entry.name !== 'index.ts')
  .map((entry) => entry.name.slice(0, -3))
  .sort();
if (iconFiles.length === 0) throw new Error('No Lucide icon modules found.');

const manifestPath = resolve(root, 'package.json');
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
manifest.exports ??= {};
manifest.exports['./icons'] = {
  types: './dist/icons/index.d.ts',
  import: './dist/icons/index.js',
};
for (const key of Object.keys(manifest.exports)) {
  if (key.startsWith('./icons/lucide/')) delete manifest.exports[key];
}
for (const name of iconFiles) {
  const jsPath = resolve(root, `dist/icons/lucide/${name}.js`);
  const typesPath = resolve(root, `dist/icons/lucide/${name}.d.ts`);
  await Promise.all([access(jsPath), access(typesPath)]);
  manifest.exports[`./icons/lucide/${name}`] = {
    types: `./dist/icons/lucide/${name}.d.ts`,
    import: `./dist/icons/lucide/${name}.js`,
  };
}
await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
console.log(`Generated ${iconFiles.length} granular Lucide icon exports.`);
