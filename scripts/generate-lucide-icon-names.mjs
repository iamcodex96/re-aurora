import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lucideDynamicIconImports } from '@lucide/icons/dynamic';
import { createLucideIconEntries } from './lib/lucide-icon-names.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const lucideManifest = JSON.parse(
  await readFile(resolve(root, 'node_modules/@lucide/icons/package.json'), 'utf8'),
);
const outputPath = resolve(root, 'src/foundations/icons/icon.constants.generated.ts');
const checkOnly = process.argv.includes('--check');
const expectedVersion = manifest.dependencies?.['@lucide/icons'];

if (!expectedVersion || lucideManifest.version !== expectedVersion) {
  throw new Error(
    `Expected @lucide/icons@${expectedVersion ?? '<missing>'}, received ${lucideManifest.version ?? '<unknown>'}.`,
  );
}
if (lucideManifest.license !== 'ISC') {
  throw new Error(
    `Expected @lucide/icons to use the ISC license, received '${lucideManifest.license}'.`,
  );
}

const slugs = Object.keys(lucideDynamicIconImports);
if (slugs.length < 1500)
  throw new Error(
    `Expected the complete Lucide dynamic icon map, found only ${slugs.length} names.`,
  );
for (const required of ['search', 'house', 'x', 'triangle-alert']) {
  if (!Object.hasOwn(lucideDynamicIconImports, required)) {
    throw new Error(`The pinned Lucide icon collection is missing required icon '${required}'.`);
  }
}

const entryMap = new Map(createLucideIconEntries(slugs));
// Preserve names already published by Aurora even when Lucide has since renamed a glyph.
let previous = '';
try {
  previous = await readFile(outputPath, 'utf8');
} catch {
  /* First generation. */
}
const legacySection = previous.match(/outline:\s*\{([\s\S]*?)\n\s*\},/);
if (legacySection) {
  const legacyPattern = /([A-Za-z_$][\w$]*):\s*['"]([a-z0-9]+(?:-[a-z0-9]+)*)['"]/g;
  for (const match of legacySection[1].matchAll(legacyPattern)) {
    const [, key, slug] = match;
    if (!key || !slug || entryMap.has(key)) continue;
    if (!Object.hasOwn(lucideDynamicIconImports, slug)) {
      throw new Error(
        `Previously published ICONS.outline.${key} targets unavailable Lucide icon '${slug}'. Add a deliberate migration alias before updating the package.`,
      );
    }
    entryMap.set(key, slug);
  }
}

const aliases = [
  ['home', 'house'],
  ['close', 'x'],
  ['warning', 'triangle-alert'],
];
for (const [key, slug] of aliases) {
  if (!Object.hasOwn(lucideDynamicIconImports, slug))
    throw new Error(`Legacy alias '${key}' targets missing Lucide icon '${slug}'.`);
  entryMap.set(key, slug);
}

const entries = [...entryMap.entries()].sort(([left], [right]) => left.localeCompare(right));
const content = [
  '// Generated from @lucide/icons/dynamic. Do not edit directly.',
  `// Source package: @lucide/icons@${lucideManifest.version}`,
  `// Contains ${slugs.length} official Lucide icon names and ${entries.length - slugs.length} Aurora compatibility aliases.`,
  'export const ICONS = {',
  '  outline: {',
  ...entries.map(([key, slug]) => `    ${JSON.stringify(key)}: ${JSON.stringify(slug)},`),
  '  },',
  '} as const;',
  '',
].join('\n');

if (checkOnly) {
  if (previous !== content)
    throw new Error(
      'Generated Lucide icon names are out of date. Run npm run icons:names:generate.',
    );
  console.log(
    `Verified ${slugs.length.toLocaleString('en-US')} Lucide icon names and ${entries.length - slugs.length} compatibility aliases.`,
  );
} else if (previous !== content) {
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, content, 'utf8');
  console.log(
    `Generated ${slugs.length.toLocaleString('en-US')} Lucide icon names and ${entries.length - slugs.length} compatibility aliases.`,
  );
} else {
  console.log(
    `Lucide icon names are synchronized (${slugs.length.toLocaleString('en-US')} icons).`,
  );
}
