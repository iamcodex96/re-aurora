import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const failures = [];

for (const [subpath, entry] of Object.entries(manifest.exports ?? {})) {
  if (!/^\.\/(actions|forms|layout|navigation|data-display|feedback|overlays|primitives)\/[a-z0-9-]+$/.test(subpath)) continue;
  for (const field of ['import', 'types']) {
    const target = entry?.[field];
    if (typeof target !== 'string' || !target.startsWith('./')) {
      failures.push(`package.json ${field} target missing for ${subpath}`);
      continue;
    }
    try { await access(resolve(root, target.slice(2))); }
    catch { failures.push(`${subpath} ${field} target does not exist: ${target}`); }
  }
}

for (const field of ['main', 'module', 'types', 'collection']) {
  const target = manifest[field];
  if (typeof target !== 'string') { failures.push(`package.json ${field} field is missing`); continue; }
  try { await access(resolve(root, target.replace(/^\.\//, ''))); }
  catch { failures.push(`package.json ${field} target does not exist: ${target}`); }
}

const rootTypesExport = manifest.exports?.['.']?.types;
if (rootTypesExport !== manifest.types) failures.push('Root exports.types must match package.json types.');
if (manifest.types !== './dist/types/index.d.ts') failures.push('Root types must target ./dist/types/index.d.ts.');

if (failures.length) {
  console.error('Stencil package outputs are missing or inconsistent:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else {
  console.log('Stencil package outputs verified (runtime, declarations, collection and component subpaths).');
}
