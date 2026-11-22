import { existsSync } from 'node:fs';
import { unlink, rename, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const legacyConfig = path.join(projectRoot, 'vitest.config.ts');
const canonicalConfig = path.join(projectRoot, 'vitest.config.mts');

if (existsSync(legacyConfig) && existsSync(canonicalConfig)) {
  await unlink(legacyConfig);
  console.log(
    'Removed stale vitest.config.ts; vitest.config.mts is the canonical ESM configuration.',
  );
} else if (existsSync(legacyConfig) && !existsSync(canonicalConfig)) {
  await rename(legacyConfig, canonicalConfig);
  console.log('Migrated vitest.config.ts to vitest.config.mts.');
}

if (!existsSync(canonicalConfig)) {
  throw new Error(
    'Missing vitest.config.mts. Restore the canonical Vitest configuration before running tests.',
  );
}

const configSource = await readFile(canonicalConfig, 'utf8');
if (!/domEnvironment\s*:\s*['"]happy-dom['"]/.test(configSource)) {
  throw new Error("vitest.config.mts must configure Stencil's DOM environment as 'happy-dom'.");
}

console.log('Vitest configuration is synchronized (ESM .mts + happy-dom).');
