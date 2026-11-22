import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const output = resolve(root, 'dist/icons');
await mkdir(output, { recursive: true });
await writeFile(
  resolve(output, 'package.json'),
  `${JSON.stringify({ type: 'module' }, null, 2)}\n`,
  'utf8',
);

// The icon TypeScript project compiles the icon entrypoint plus its internal
// Basics bridge under dist/icons/{foundations,integrations}. Keep the public
// package subpath stable through a small root facade.
await writeFile(
  resolve(output, 'index.js'),
  [
    '// Generated public icon entrypoint. Do not edit directly.',
    'export * from "./foundations/icons/index.js";',
    '',
  ].join('\n'),
  'utf8',
);
await writeFile(
  resolve(output, 'index.d.ts'),
  [
    '// Generated public icon declarations. Do not edit directly.',
    'export * from "./foundations/icons/index.js";',
    '',
  ].join('\n'),
  'utf8',
);

console.log(
  'Finalized the ESM icon foundations package with a stable public entrypoint. Lucide SVG data remains in on-demand upstream chunks.',
);
