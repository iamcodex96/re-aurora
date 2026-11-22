import { rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const generatedLegacyPaths = [
  'src/foundations/icons/tabler-outline',
  'src/foundations/icons/tabler-filled',
  'src/foundations/icons/lucide',
  'src/foundations/icons/tabler-outline.constants.generated.ts',
  'src/foundations/icons/tabler-filled.constants.generated.ts',
  'src/components/primitives/au-icon/built-in-icon-loader.generated.ts',
  'dist/icons',
  'dist/icons/tabler-outline',
  'dist/icons/tabler-filled',
  'dist/icons/lucide',
  'dist/licenses/tabler-icons-MIT.txt',
  'dist/licenses/tabler-icons-outline-source.txt',
  'dist/licenses/tabler-icons-filled-source.txt',
];

for (const path of generatedLegacyPaths) {
  await rm(resolve(root, path), { recursive: true, force: true });
}

console.log('Removed obsolete icon catalogues and previous generated icon package output.');
