import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');

await mkdir(dist, { recursive: true });
await cp(resolve(root, 'src/scss'), resolve(dist, 'scss'), { recursive: true });
await cp(resolve(root, 'src/foundations'), resolve(dist, 'foundations'), {
  recursive: true,
  filter: (source) => source.endsWith('.scss') || !source.includes('.'),
});

const builds = [
  ['src/styles/global.scss', 'dist/styles.css'],
  ['src/styles/themes/glass.scss', 'dist/themes/glass.css'],
  ['src/styles/themes/minimal.scss', 'dist/themes/minimal.css'],
  ['src/styles/utilities.scss', 'dist/utilities.css'],
  ['src/styles/utilities-base.scss', 'dist/utilities/base.css'],
];

const compiled = new Map();
for (const [input, output] of builds) {
  const result = sass.compile(resolve(root, input), { style: 'expanded' });
  compiled.set(output, result.css);
  const outputPath = resolve(root, output);
  await mkdir(dirname(outputPath), { recursive: true });
  // base.css is written below, with its final newline, so the full file is base plus responsive.
  if (output !== 'dist/utilities/base.css') await writeFile(outputPath, result.css, 'utf8');
  console.log(`Built ${output}`);
}

// UT-D3: `utilities.css` starts with the tokens plus every family's base rules, so the two layers
// split it exactly: base.css is that prefix, responsive.css is the breakpoint variants only.
const fullUtilities = compiled.get('dist/utilities.css');
const baseUtilities = compiled.get('dist/utilities/base.css');
if (!fullUtilities.startsWith(baseUtilities)) {
  throw new Error(
    'utilities.css must start with the output of utilities-base.scss (tokens plus base rules); the layer split would be wrong.',
  );
}
const responsiveUtilities = fullUtilities.slice(baseUtilities.length).trimStart();
await writeFile(resolve(root, 'dist/utilities/base.css'), `${baseUtilities}\n`, 'utf8');
await writeFile(resolve(root, 'dist/utilities/responsive.css'), responsiveUtilities, 'utf8');
console.log('Built dist/utilities/responsive.css');

const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
if (!manifest.files?.includes('dist/')) {
  throw new Error('Package allowlist must include dist/ to publish Sass and CSS assets.');
}
