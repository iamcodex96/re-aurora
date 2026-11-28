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
  // The internal ambient declaration for Lucide's untyped per-icon subpath is not public (IC-D2).
  .filter(
    (path) =>
      /^(src|tests|stories|\.storybook|\.github)\//.test(path) ||
      /(^|\/)lucide-icon-modules[^/]*$/.test(path),
  );

// Public modules that are plain modules (not decorated components) must ship in the tarball and must
// not pull in a decorated component: the `./*/constants` sidecars, the public services (for example
// `./feedback/au-toast/service`) and the shared modules. A top-level grep is not enough, so every
// relative import is followed transitively, in the runtime graph and in the type graph (a `.mjs`
// specifier resolves to a `.d.mts` declaration). A file counts as a component when it declares
// `static get is()` or defines a custom element.
const publicModuleSubpaths = [
  ...new Set([
    './feedback/au-toast/service',
    './clipboard',
    './theme',
    './observers',
    './announcer',
    './flux',
    './icons/mdi',
    './icons/autoload',
    ...Object.keys(manifest.exports ?? {}).filter((subpath) => /^\.\/.+\/constants$/.test(subpath)),
  ]),
];
const componentMarkers = [
  /static\s+get\s+is\s*\(/,
  /customElements\s*\.\s*define\s*\(/,
  /defineCustomElement/,
];
const importPattern =
  /(?:^|\n)\s*(?:import|export)\s[^;]*?\bfrom\s*['"](\.[^'"]+)['"]|(?:^|\n)\s*import\s*['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]\s*\)/g;
// A specifier names a file (`./x.js`, `./x.mjs`), a module without extension (`./x`) or a directory (`./x`).
const runtimeCandidates = (target) =>
  /\.[cm]?js$/.test(target) ? [target] : [`${target}.js`, `${target}/index.js`];
const declarationCandidates = (target) => {
  if (/\.mjs$/.test(target)) return [target.replace(/\.mjs$/, '.d.mts')];
  if (/\.cjs$/.test(target)) return [target.replace(/\.cjs$/, '.d.cts')];
  if (/\.js$/.test(target)) return [target.replace(/\.js$/, '.d.ts')];
  return [`${target}.d.ts`, `${target}/index.d.ts`];
};
const serviceProblems = [];
// AC-7.TH3 (package level, DD-46): the packed `./theme` export resolves, exposes the public names
// (checked in scripts/check-component-outputs.mjs, run by `build:lib`) and reaches no component. A
// problem found for it is reported with the ID, so that a failure traces to the criterion.
const THEME_CRITERION = 'AC-7.TH3';
const MODULE_CRITERIA = {
  './observers': 'AC-8.OB12',
  './announcer': 'AC-8.AN9',
  './flux': 'AC-8.FX8',
  './icons/mdi': 'AC-8.MD6',
  './icons/autoload': 'AC-8.IC11',
};
const problemPrefix = (subpath) =>
  subpath === './theme'
    ? `${THEME_CRITERION}: `
    : MODULE_CRITERIA[subpath]
      ? `${MODULE_CRITERIA[subpath]}: `
      : '';
async function walkModuleGraph(subpath, kind, entry, candidatesOf) {
  const queue = [entry.replace(/^\.\//, '')];
  const seen = new Set();
  while (queue.length > 0) {
    const file = queue.shift();
    if (seen.has(file)) continue;
    seen.add(file);
    if (!included.has(file)) {
      serviceProblems.push(
        `${problemPrefix(subpath)}${subpath} (${kind}) reaches ${file}, which is not in the tarball.`,
      );
      continue;
    }
    const source = await readFile(new URL(`../${file}`, import.meta.url), 'utf8');
    if (kind === 'import' && componentMarkers.some((marker) => marker.test(source))) {
      serviceProblems.push(
        `${problemPrefix(subpath)}${subpath} reaches a decorated component through ${file}.`,
      );
    }
    for (const match of source.matchAll(importPattern)) {
      const specifier = match[1] ?? match[2] ?? match[3];
      const target = posix.normalize(posix.join(posix.dirname(file), specifier));
      const candidates = candidatesOf(target);
      queue.push(candidates.find((candidate) => included.has(candidate)) ?? candidates[0]);
    }
  }
}
for (const subpath of publicModuleSubpaths) {
  const exported = manifest.exports?.[subpath];
  const entry = exported?.import;
  if (typeof entry !== 'string') {
    serviceProblems.push(`${problemPrefix(subpath)}${subpath} is not exported from package.json.`);
    continue;
  }
  await walkModuleGraph(subpath, 'import', entry, runtimeCandidates);
  if (typeof exported.types === 'string')
    await walkModuleGraph(subpath, 'types', exported.types, declarationCandidates);
}
if (serviceProblems.length > 0) {
  console.error(`Public module problems:\n- ${serviceProblems.join('\n- ')}`);
  process.exitCode = 1;
}

// AC-8.UT8: the packed tarball resolves the utility layers and the Sass entry, and `./utilities.css`
// keeps its target (the full file, base plus responsive).
const UTILITY_EXPORTS = {
  './utilities.css': 'dist/utilities.css',
  './utilities/base.css': 'dist/utilities/base.css',
  './utilities/responsive.css': 'dist/utilities/responsive.css',
  './scss/utilities': 'dist/scss/utilities/_index.scss',
};
for (const [subpath, file] of Object.entries(UTILITY_EXPORTS)) {
  const exported = manifest.exports?.[subpath];
  const target = typeof exported === 'string' ? exported : exported?.sass;
  if (target?.replace(/^\.\//, '') !== file) {
    missing.push(`AC-8.UT8: ${subpath} must export ${file} (found ${JSON.stringify(exported)}).`);
  } else if (!included.has(file)) {
    missing.push(`AC-8.UT8: ${file} (${subpath}) is not in the tarball.`);
  }
}

if (missing.length > 0 || forbidden.length > 0) {
  if (missing.length > 0) console.error(`Missing package targets:\n- ${missing.join('\n- ')}`);
  if (forbidden.length > 0)
    console.error(`Unexpected development files in package:\n- ${forbidden.join('\n- ')}`);
  process.exitCode = 1;
} else if (serviceProblems.length === 0) {
  console.log(
    `${THEME_CRITERION} verified: ./theme is exported, ships in the tarball and reaches no component.`,
  );
  console.log(
    `Package content check passed (${pack.files.length} files, ${required.length} entrypoint targets).`,
  );
}
