import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const output = resolve(root, 'dist/icons');
await mkdir(output, { recursive: true });
await writeFile(resolve(output, 'package.json'), `${JSON.stringify({ type: 'module' }, null, 2)}\n`, 'utf8');
console.log('Finalized ESM icon package output.');
