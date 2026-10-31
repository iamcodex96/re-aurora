import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const configDir = resolve(root, '.storybook');
const mainPath = resolve(configDir, 'main.ts');
const previewPath = resolve(configDir, 'preview.ts');
const registrationPath = resolve(configDir, 'register-components.mjs');
const errors = [];

async function readRequired(path, label) {
  try {
    return await readFile(path, 'utf8');
  } catch {
    errors.push(`${label} is missing. Run npm run repair:storybook-config, then rebuild.`);
    return '';
  }
}

const main = await readRequired(mainPath, '.storybook/main.ts');
const preview = await readRequired(previewPath, '.storybook/preview.ts');
const registration = await readRequired(registrationPath, '.storybook/register-components.mjs');

if (main && /docs\s*:\s*\{[^}]*autodocs\s*:/.test(main)) {
  errors.push(".storybook/main.ts contains the obsolete docs.autodocs option. Enable Autodocs through tags in preview.ts.");
}
if (main && !main.includes("@storybook/web-components-vite")) {
  errors.push('.storybook/main.ts must use @storybook/web-components-vite.');
}
if (main && !main.includes('../src/**/*.stories.')) {
  errors.push('.storybook/main.ts must discover stories under src/.');
}
if (preview && !preview.includes("import './register-components.mjs'")) {
  errors.push(".storybook/preview.ts must import './register-components.mjs'.");
}
if (preview && !/tags\s*:\s*\[['"]autodocs['"]\]/.test(preview)) {
  errors.push(".storybook/preview.ts must enable Autodocs through tags: ['autodocs'].");
}

const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const expectedImports = Object.values(packageJson.exports ?? {})
  .filter((entry) => typeof entry === 'object' && typeof entry.import === 'string' && entry.import.startsWith('./dist/components/'))
  .map((entry) => `../${entry.import.slice(2)}`);
for (const expectedImport of expectedImports) {
  if (!registration.includes(expectedImport)) {
    errors.push(`Generated Storybook registration is missing ${expectedImport}. Rebuild the library.`);
  }
}

if (errors.length) {
  console.error('Storybook configuration check failed:\n- ' + errors.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(`Storybook configuration verified (${expectedImports.length} component registrations).`);
}
