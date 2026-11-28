import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const mainPath = resolve(root, '.storybook/main.ts');
const previewPath = resolve(root, '.storybook/preview.ts');
const previewHeadPath = resolve(root, '.storybook/preview-head.html');
const [main, preview, previewHead] = await Promise.all([
  readFile(mainPath, 'utf8'),
  readFile(previewPath, 'utf8'),
  readFile(previewHeadPath, 'utf8').catch(() => ''),
]);
const errors = [];
if (/docs\s*:\s*\{[^}]*autodocs\s*:/.test(main)) {
  errors.push(
    'Found obsolete docs.autodocs in .storybook/main.ts. Run `npm run repair:storybook-config`.',
  );
}
if (!main.includes('@storybook/web-components-vite')) {
  errors.push('.storybook/main.ts must use @storybook/web-components-vite.');
}
if (!main.includes('../src/**/*.stories.')) {
  errors.push('.storybook/main.ts must discover src/**/*.stories.*.');
}
if (!preview.includes("tags: ['autodocs']")) {
  errors.push(".storybook/preview.ts must configure Autodocs using tags: ['autodocs'].");
}
if (!previewHead) {
  errors.push('.storybook/preview-head.html is missing. Run `npm run repair:storybook-config`.');
} else if (!previewHead.includes('family=Lato') || !previewHead.includes('family=Montserrat')) {
  errors.push('.storybook/preview-head.html must load the Lato and Montserrat font families.');
}
if (!preview.includes("import './register-components.mjs'")) {
  errors.push(".storybook/preview.ts must import './register-components.mjs'.");
}
if (!/import\s+['"]\.\.\/dist\/utilities\.css['"]\s*;?/.test(preview)) {
  errors.push(
    ".storybook/preview.ts must import '../dist/utilities.css' so foundation utility stories render as documented.",
  );
}
if (
  !/import\s*\{\s*enableIconAutoload\s*\}\s*from\s*['"]\.\.\/src\/foundations\/icons\/autoload['"]/.test(
    preview,
  ) ||
  !/^\s*enableIconAutoload\(\)\s*;?\s*$/m.test(preview)
) {
  errors.push(
    '.storybook/preview.ts must call enableIconAutoload() (AC-8.IC10): the stories render any icon by name.',
  );
}
if (
  !/storySort\s*:\s*\{\s*order\s*:\s*\[\s*['"]Introduction['"]\s*,\s*['"]Foundations['"]\s*,?\s*\]/.test(
    preview,
  )
) {
  errors.push(
    ".storybook/preview.ts must set parameters.options.storySort.order to ['Introduction', 'Foundations'] (AC-L1): the landing page is the first sidebar entry.",
  );
}
if (
  !/colorScheme\s*:\s*\{/.test(preview) ||
  !/value:\s*['"]light['"]/.test(preview) ||
  !/value:\s*['"]dark['"]/.test(preview)
) {
  errors.push(
    '.storybook/preview.ts must declare the colorScheme toolbar global with light and dark items (AC-L2).',
  );
}
if (errors.length) {
  console.error('Storybook source configuration check failed:\n- ' + errors.join('\n- '));
  process.exitCode = 1;
} else {
  console.log('Storybook source configuration passed (Web Components + Storybook 10).');
}
