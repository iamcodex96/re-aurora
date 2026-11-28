// Generates the Vue `GlobalComponents` augmentation (spec phase5-step8-foundations, CE-D3).
//   node scripts/generate-vue-types.mjs             writes dist/types/vue.d.ts from dist/custom-elements.json
//                                                    (run by `build:lib`, after the Stencil build)
//   node scripts/generate-vue-types.mjs --typecheck writes tests/types/generated/vue-global-components.generated.ts
//                                                    from src/components.d.ts, so that `npm run typecheck`
//                                                    (AC-8.CE4) does not need a build
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { declaredTags } from './lib/custom-elements-check.mjs';
import { renderVueTypes } from './lib/vue-types.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const forTypecheck = process.argv.includes('--typecheck');

let tags;
let output;
let text;
if (forTypecheck) {
  const components = await readFile(resolve(root, 'src/components.d.ts'), 'utf8');
  const map = components.match(/interface HTMLElementTagNameMap\s*\{([^}]*)\}/)?.[1] ?? '';
  tags = [...map.matchAll(/"(au-[a-z0-9-]+)"\s*:/g)].map((match) => match[1]);
  output = resolve(root, 'tests/types/generated/vue-global-components.generated.ts');
  text = renderVueTypes(tags, {
    componentsModule: '../../../src/components',
    source: 'src/components.d.ts',
  });
} else {
  const manifest = JSON.parse(await readFile(resolve(root, 'dist/custom-elements.json'), 'utf8'));
  tags = declaredTags(manifest);
  output = resolve(root, 'dist/types/vue.d.ts');
  text = renderVueTypes(tags, {
    componentsModule: './components',
    source: 'dist/custom-elements.json',
  });
}
if (tags.length === 0) throw new Error('No au-* tag was found: refusing to write an empty file.');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, text, 'utf8');
console.log(`Generated ${output.slice(root.length + 1)} for ${tags.length} tags.`);
