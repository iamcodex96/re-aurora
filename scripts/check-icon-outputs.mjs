import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const failures = [];
if (typeof manifest.dependencies?.['@lucide/icons'] !== 'string') {
  failures.push('The runtime dependency @lucide/icons must be declared in package.json.');
}
const iconExports = Object.entries(manifest.exports ?? {}).filter(([key]) => key.startsWith('./icons/lucide/'));
if (iconExports.length === 0) failures.push('No granular Lucide icon exports are declared.');
for (const [subpath, entry] of iconExports) {
  for (const field of ['import', 'types']) {
    const target = entry?.[field];
    if (typeof target !== 'string') {
      failures.push(`${subpath} is missing its ${field} export.`);
      continue;
    }
    try { await access(resolve(root, target.slice(2))); }
    catch { failures.push(`${subpath} ${field} output is missing: ${target}`); }
  }
}
for (const target of ['./dist/icons/index.js', './dist/icons/index.d.ts', './dist/icons/icon.constants.d.ts', './dist/icons/package.json']) {
  try { await access(resolve(root, target.slice(2))); }
  catch { failures.push(`Icon package output is missing: ${target}`); }
}
try {
  const rootTypes = await readFile(resolve(root, 'dist/icons/index.d.ts'), 'utf8');
  if (!rootTypes.includes('ICONS') || !rootTypes.includes('ICON_SIZES')) {
    failures.push('The public icon declarations must expose both ICONS and ICON_SIZES.');
  }
} catch {
  // Missing output is already reported by the required-file checks above.
}
if (failures.length) {
  console.error('Aurora icon package validation failed:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(`Aurora icon package verified (${iconExports.length} granular icon modules).`);
}
