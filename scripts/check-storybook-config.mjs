import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mainPath = resolve(root, '.storybook/main.ts');
const previewPath = resolve(root, '.storybook/preview.ts');
const [main, preview] = await Promise.all([
  readFile(mainPath, 'utf8'),
  readFile(previewPath, 'utf8'),
]);
const errors = [];
if (/docs\s*:\s*\{[^}]*autodocs\s*:/.test(main)) {
  errors.push('Found obsolete docs.autodocs in .storybook/main.ts. Run `npm run repair:storybook-config`.');
}
if (!main.includes("@storybook/web-components-vite")) {
  errors.push('.storybook/main.ts must use @storybook/web-components-vite.');
}
if (!main.includes('../src/**/*.stories.')) {
  errors.push('.storybook/main.ts must discover src/**/*.stories.*.');
}
if (!preview.includes("tags: ['autodocs']")) {
  errors.push(".storybook/preview.ts must configure Autodocs using tags: ['autodocs'].");
}
if (!preview.includes("import './register-components.mjs'")) {
  errors.push(".storybook/preview.ts must import './register-components.mjs'.");
}
if (!/import\s+['"]\.\.\/dist\/utilities\.css['"]\s*;?/.test(preview)) {
  errors.push(".storybook/preview.ts must import '../dist/utilities.css' so foundation utility stories render as documented.");
}
if (errors.length) {
  console.error('Storybook source configuration check failed:\n- ' + errors.join('\n- '));
  process.exitCode = 1;
} else {
  console.log('Storybook source configuration passed (Web Components + Storybook 10).');
}
