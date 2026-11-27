import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkStoryConvention,
  findComponentStoryFiles,
  formatStoryConventionErrors,
} from './lib/story-convention.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const errors = checkStoryConvention(root);

if (errors.length) {
  console.error(formatStoryConventionErrors(errors));
  process.exitCode = 1;
} else {
  console.log(
    `Story convention verified (${findComponentStoryFiles(root).length} component story files export exactly Playground, Variants and Usage).`,
  );
}
