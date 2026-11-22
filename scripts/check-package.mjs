import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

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

if (missing.length > 0 || forbidden.length > 0) {
  if (missing.length > 0) console.error(`Missing package targets:\n- ${missing.join('\n- ')}`);
  if (forbidden.length > 0)
    console.error(`Unexpected development files in package:\n- ${forbidden.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    `Package content check passed (${pack.files.length} files, ${required.length} entrypoint targets).`,
  );
}
