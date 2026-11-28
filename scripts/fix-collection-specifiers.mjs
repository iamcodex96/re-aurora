// Stencil's `dist/collection` keeps extensionless relative specifiers (`./warn-once`, `../constants`),
// which a bundler resolves but Node's ESM loader and a browser import map do not. The public plain
// modules (`./clipboard`, `./theme`, `./announcer`, the `*/constants` sidecars) ship from that folder, so
// this rewrites each relative specifier to the file it names (`./x.js` or `./x/index.js`). Run after
// `stencil build`; it is idempotent. AC-P6.1 (Phase 6): the packed sidecars import in plain Node ESM.
import { existsSync, statSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const collection = join(root, 'dist/collection');
const pattern = /((?:\bfrom|\bimport)\s*\(?\s*)(['"])(\.{1,2}\/[^'"]*)\2/g;

async function* walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.name.endsWith('.js')) yield path;
  }
}

function resolveSpecifier(from, specifier) {
  if (/\.[cm]?js$|\.json$|\.css$/.test(specifier)) return specifier;
  const base = resolve(dirname(from), specifier);
  if (existsSync(`${base}.js`)) return `${specifier}.js`;
  if (existsSync(base) && statSync(base).isDirectory() && existsSync(join(base, 'index.js')))
    return `${specifier.replace(/\/$/, '')}/index.js`;
  return specifier;
}

let rewritten = 0;
for await (const file of walk(collection)) {
  const source = await readFile(file, 'utf8');
  const next = source.replace(pattern, (match, prefix, quote, specifier) => {
    const target = resolveSpecifier(file, specifier);
    if (target === specifier) return match;
    rewritten += 1;
    return `${prefix}${quote}${target}${quote}`;
  });
  if (next !== source) await writeFile(file, next);
}
console.log(`Resolved ${rewritten} extensionless relative specifier(s) in dist/collection.`);
