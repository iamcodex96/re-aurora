import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { posix } from 'node:path';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const output = execFileSync('npm', ['pack', '--dry-run', '--json'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
});
const [pack] = JSON.parse(output);

if (!pack || !Array.isArray(pack.files)) {
  throw new Error('npm pack did not return a readable package file list.');
}

const included = new Set(pack.files.map(({ path }) => path));
const required = [
  manifest.main,
  manifest.module,
  manifest.types,
  manifest.collection,
  manifest.sass,
  'dist/tokens.mjs',
  'dist/tokens.cjs',
  'dist/tokens.d.ts',
]
  .filter(Boolean)
  .map((path) => path.replace(/^\.\//, ''));

function collectExportTargets(value, targets = []) {
  if (typeof value === 'string' && value.startsWith('./')) {
    targets.push(value.slice(2));
  } else if (value && typeof value === 'object') {
    for (const nested of Object.values(value)) collectExportTargets(nested, targets);
  }
  return targets;
}

for (const value of Object.values(manifest.exports ?? {})) {
  required.push(...collectExportTargets(value));
}

const expandedRequired = [];
const missing = [];
for (const target of [...new Set(required)]) {
  if (!target.includes('*')) {
    expandedRequired.push(target);
    continue;
  }

  const [prefix, suffix = ''] = target.split('*');
  const matches = [...included].filter((path) => path.startsWith(prefix) && path.endsWith(suffix));
  if (matches.length === 0) missing.push(target);
  else expandedRequired.push(...matches);
}
for (const path of expandedRequired) {
  if (!included.has(path)) missing.push(path);
}
const forbidden = pack.files
  .map(({ path }) => path)
  .filter((path) => /^(src|tests|stories|\.storybook|\.github)\//.test(path));

// Public service modules (for example `./feedback/au-toast/service`) must ship in the tarball and
// must not pull in a decorated component. A top-level grep is not enough, so every relative import
// is followed transitively. A file counts as a component when it declares `static get is()` or
// defines a custom element.
const publicServiceModules = ['./feedback/au-toast/service', './clipboard', './theme'];
const componentMarkers = [
  /static\s+get\s+is\s*\(/,
  /customElements\s*\.\s*define\s*\(/,
  /defineCustomElement/,
];
const importPattern =
  /(?:^|\n)\s*(?:import|export)\s[^;]*?\bfrom\s*['"](\.[^'"]+)['"]|(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
const serviceProblems = [];
for (const subpath of publicServiceModules) {
  const entry = manifest.exports?.[subpath]?.import;
  if (typeof entry !== 'string') {
    serviceProblems.push(`${subpath} is not exported from package.json.`);
    continue;
  }
  const queue = [entry.replace(/^\.\//, '')];
  const seen = new Set();
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!included.has(file)) {
      serviceProblems.push(`${subpath} reaches ${file}, which is not in the tarball.`);
      continue;
    }
    const source = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    if (componentMarkers.some((marker) => marker.test(source))) {
      serviceProblems.push(`${subpath} reaches a decorated component through ${file}.`);
    }
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1] ?? match[2] ?? match[3];
      const target = posix.normalize(posix.join(posix.dirname(file), specifier));
      // A specifier names a file (`./x.js`, `./x.mjs`), a module without extension (`./x`) or a directory (`./x`).
      const candidates = /\.[cm]?js$/.test(target)
        ? [target]
        : [`${target}.js`, `${target}/index.js`];
      queue.push(candidates.find((candidate) => included.has(candidate)) ?? candidates[0]);
    }
  }
}
if (serviceProblems.length > 0) {
  console.error(`Public service module problems:\n- ${serviceProblems.join('\n- ')}`);
  process.exitCode = 1;
}

if (missing.length > 0 || forbidden.length > 0) {
  if (missing.length > 0) console.error(`Missing package targets:\n- ${missing.join('\n- ')}`);
  if (forbidden.length > 0)
    console.error(`Unexpected development files in package:\n- ${forbidden.join('\n- ')}`);
  process.exitCode = 1;
} else if (serviceProblems.length === 0) {
  console.log(
    `Package content check passed (${pack.files.length} files, ${required.length} entrypoint targets).`,
  );
}
