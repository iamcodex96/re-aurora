import { rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const targets = ['.stencil', 'dist', 'loader'];

for (const target of targets) {
  await rm(join(root, target), { recursive: true, force: true });
}

console.log(`Removed Stencil cache and generated outputs: ${targets.join(', ')}.`);
