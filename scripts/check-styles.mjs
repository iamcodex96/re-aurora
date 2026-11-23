import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const requiredRules = [
  '--aurora-color-canvas',
  '--aurora-color-surface: #ffffff',
  '--aurora-color-text',
  '--aurora-focus-ring-width: 2px',
  '--aurora-focus-ring-offset: 2px',
  '--aurora-focus-ring-color: var(--aurora-color-focus)',
  '--aurora-disabled-opacity: 0.58',
  '--aurora-disabled-cursor: not-allowed',
  '--aurora-motion-duration-long: 1000ms',
  '--aurora-font-family-sans:',
  '--aurora-font-family-body:',
  '--aurora-font-family-heading:',
  '--aurora-font-family-description:',
  '--aurora-font-family-small:',
  '--aurora-font-family-mono:',
  '--aurora-font-size-4xl: 2.25rem',
  '--aurora-letter-spacing-tight: -0.025em',
  '@media (prefers-reduced-motion: reduce)',
  '@media (forced-colors: active)',
  '--aurora-color-surface: Canvas !important',
  '--aurora-color-text: CanvasText !important',
  'au-tab-panel:not(:defined)',
];

const stylesheetPath = resolve(root, 'dist/styles.css');
let css;
try {
  css = await readFile(stylesheetPath, 'utf8');
} catch {
  throw new Error(
    'Public stylesheet is missing at dist/styles.css. Run npm run build:styles first.',
  );
}

const missing = requiredRules.filter((rule) => !css.includes(rule));
if (missing.length > 0) {
  throw new Error(
    `Public stylesheet is missing required foundation rules:\n- ${missing.join('\n- ')}`,
  );
}

const utilitiesPath = resolve(root, 'dist/utilities.css');
let utilities;
try {
  utilities = await readFile(utilitiesPath, 'utf8');
} catch {
  throw new Error(
    'Utility stylesheet is missing at dist/utilities.css. Run npm run build:styles first.',
  );
}

const requiredUtilityRules = [
  '.font-heading',
  '.font-description',
  '.font-small',
  '.font-mono',
  '.p-6',
  '.pl-2',
  '.px-10',
  '.m-6',
  '.mx-auto',
  '.gap-3',
  '.p-md-6',
  '.d-md-flex',
  '.justify-content-lg-between',
  '.w-md-50',
  '.text-lg-center',
  '.bg-md-surface',
  '.position-lg-relative',
  '.flex-md-grow-1',
  '.col-md-6',
  '.border',
  '.border-2',
  '.border-top',
  '.border-start',
  '.border-dashed',
  '.border-md-3',
  '.border-md-top-0',
  '.rounded-lg',
];
const missingUtilities = requiredUtilityRules.filter((rule) => !utilities.includes(rule));
if (missingUtilities.length > 0) {
  throw new Error(
    `Utility stylesheet is missing required responsive utility rules:\n- ${missingUtilities.join('\n- ')}`,
  );
}

console.log(
  'Public and utility stylesheets verified (semantic fonts, typography utilities, reduced motion and forced colors).',
);
