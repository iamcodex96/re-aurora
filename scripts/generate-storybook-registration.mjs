import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const componentExports = Object.entries(packageJson.exports ?? {})
  .filter(
    ([subpath, entry]) =>
      /^\.\/[^/]+\/[^/]+$/.test(subpath) &&
      typeof entry === 'object' &&
      typeof entry.import === 'string' &&
      entry.import.startsWith('./dist/components/'),
  )
  .map(([, entry]) => `import '../${entry.import.slice(2)}';`)
  .sort();

if (componentExports.length === 0) {
  throw new Error('No component subpath exports point to dist/components/*.js.');
}

const outputPath = resolve(root, '.storybook/register-components.mjs');
await mkdir(dirname(outputPath), { recursive: true });
const contents = [
  '/** Generated from package.json component exports. Do not edit manually. */',
  ...componentExports,
  '',
].join('\n');
await writeFile(outputPath, contents, 'utf8');
console.log(`Generated Storybook component registration (${componentExports.length} components).`);
