import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyConfig = path.join(projectRoot, 'vitest.config.ts');
const canonicalConfig = path.join(projectRoot, 'vitest.config.mts');

if (existsSync(legacyConfig)) {
  throw new Error(
    'Legacy vitest.config.ts is present and may override vitest.config.mts. Run npm run repair:vitest-config.',
  );
}
if (!existsSync(canonicalConfig)) {
  throw new Error('Missing canonical vitest.config.mts.');
}

const source = await readFile(canonicalConfig, 'utf8');
if (!/domEnvironment\s*:\s*['"]happy-dom['"]/.test(source)) {
  throw new Error("Stencil component tests must use domEnvironment: 'happy-dom'.");
}

console.log('Vitest configuration verified (single ESM config, happy-dom component environment).');
