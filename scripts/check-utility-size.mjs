import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { UTILITY_BUDGETS, findBudgetOverruns, gzipSize } from './lib/utility-checks.mjs';

// AC-8.UT7 (package level): measures each produced utility file (zlib level 9, as in the spec's
// measurements) against its budget. The per-family sizes do not add up to the combined file, so the
// artifacts are measured, not summed. Raising a budget is a reviewed change to scripts/lib/utility-checks.mjs.
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const sizes = {};
for (const file of Object.keys(UTILITY_BUDGETS)) {
  let css;
  try {
    css = await readFile(resolve(root, 'dist', file), 'utf8');
  } catch {
    throw new Error(`AC-8.UT7: dist/${file} is missing. Run npm run build:styles first.`);
  }
  sizes[file] = gzipSize(css);
  console.log(
    `dist/${file}: ${sizes[file].toLocaleString('en-US')} B gzip (budget ${UTILITY_BUDGETS[file].toLocaleString('en-US')} B)`,
  );
}

const overruns = findBudgetOverruns(sizes);
if (overruns.length > 0) {
  throw new Error(
    `AC-8.UT7: utility size budget exceeded:\n- ${overruns
      .map(({ file, size, budget }) => `dist/${file}: ${size} B gzip > ${budget} B`)
      .join('\n- ')}`,
  );
}
console.log('AC-8.UT7: utility sizes are within budget.');
