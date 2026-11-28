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

if (
  !/plugins\s*:\s*\[\s*lazyEntryCachePlugin\(\)\s*\]\s*,\s*test\s*:\s*\{\s*name\s*:\s*'component'/.test(
    source,
  )
) {
  throw new Error(
    "The 'component' project must register lazyEntryCachePlugin() (scripts/lib/vitest-lazy-entry-cache.mjs): " +
      'without it Vitest reuses a stale Stencil lazy-loader transform after a component is added and specs time out with "Unknown variable dynamic import".',
  );
}

console.log(
  'Vitest configuration verified (single ESM config, happy-dom component environment, lazy-entry cache guard).',
);
