import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const requiredRules = [
  '--aurora-color-canvas',
  '--aurora-color-surface: #ffffff',
  '--aurora-color-text',
  '--aurora-motion-duration-long: 1000ms',
  '--aurora-font-family-sans:',
  '--aurora-font-family-mono:',
  '--aurora-font-size-4xl: 2.25rem',
  '--aurora-letter-spacing-tight: -0.025em',
  '@media (prefers-reduced-motion: reduce)',
  '@media (forced-colors: active)',
  '--aurora-color-surface: Canvas !important',
  '--aurora-color-text: CanvasText !important',
];

const stylesheetPath = resolve(root, 'dist/styles.css');
let css;
try {
  css = await readFile(stylesheetPath, 'utf8');
} catch {
  throw new Error('Public stylesheet is missing at dist/styles.css. Run npm run build:styles first.');
}

const missing = requiredRules.filter((rule) => !css.includes(rule));
if (missing.length > 0) {
  throw new Error(`Public stylesheet is missing required foundation rules:\n- ${missing.join('\n- ')}`);
}

console.log('Public stylesheet verified (semantic defaults, reduced motion and forced colors).');
