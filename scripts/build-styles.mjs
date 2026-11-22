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
];

for (const [input, output] of builds) {
  const result = sass.compile(resolve(root, input), { style: 'expanded' });
  const outputPath = resolve(root, output);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, result.css, 'utf8');
  console.log(`Built ${output}`);
}

const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
if (!manifest.files?.includes('dist/')) {
  throw new Error('Package allowlist must include dist/ to publish Sass and CSS assets.');
}
