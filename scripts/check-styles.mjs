import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  checkLayerSplit,
  compareClassSnapshot,
  extractClassSelectors,
  gzipSize,
} from './lib/utility-checks.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const requiredRules = [
  '--aurora-color-canvas',
  '--aurora-color-surface: #ffffff',
  '--aurora-color-text',
  '--aurora-focus-ring-width: 2px',
  '--aurora-focus-ring-offset: 2px',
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

// AC-8.CD7 (package level): the stretched-link pattern of the link card lives in the global
// stylesheet, so a light-DOM link in a card slot can use it (CD-D1, CD-D2).
const requiredCardLinkRules = [
  '.aurora-card-link::after',
  '.aurora-card-link:focus-visible::after',
];
const missingCardLinkRules = requiredCardLinkRules.filter((rule) => !css.includes(rule));
if (missingCardLinkRules.length > 0) {
  throw new Error(
    `AC-8.CD7: dist/styles.css is missing the link card rules:\n- ${missingCardLinkRules.join('\n- ')}`,
  );
}

// AC-9.TBP1 (package level): the cell rules of au-table live in the global stylesheet, with zero
// specificity, so a table is styled before the element upgrades and any consumer rule wins
// (TB-D3). The gzip size has an absolute budget: it is the price every consumer of styles.css pays.
// Raising it is a reviewed change (au-skeleton, phase5-step9-skeleton.md SK-D9, shares the file).
const STYLES_GZIP_BUDGET = 3_400;
const requiredTableRules = [
  ['cell rules of the direct table', /:where\(au-table > table > [^{]*\b(?:th|td)\b[^{]*\)\s*\{/],
  ['sort indicator', /:where\([^{]*th\[data-table-sort\] > button\)::after\s*\{/],
  ['numeric cells', /:where\([^{]*\[data-table-numeric\]\)\s*\{/],
  ['sticky header cells', /:where\(au-table\[sticky-header\] > [^{]*\bth\b[^{]*\)\s*\{/],
  ['display block before upgrade', /:where\(au-table\)\s*\{[^}]*display:\s*block/],
];
// au-skeleton (phase5-step9-skeleton.md SK-D9): a static bar before the element is defined.
if (!/au-skeleton:not\(:defined\)\s*\{[^}]*display:\s*block/.test(css)) {
  throw new Error('AC-9.SK12: dist/styles.css is missing the au-skeleton:not(:defined) rule.');
}
const missingTableRules = requiredTableRules
  .filter(([, pattern]) => !pattern.test(css))
  .map(([name]) => name);
if (missingTableRules.length > 0) {
  throw new Error(
    `AC-9.TBP1: dist/styles.css is missing the au-table rules:\n- ${missingTableRules.join('\n- ')}`,
  );
}
// Every selector that names the table must be zero specificity: once the :where() groups are
// removed, only combinators and pseudo-elements may remain (no type, class, id or attribute).
const withoutWhere = (selector) => {
  let rest = selector;
  for (;;) {
    const start = rest.indexOf(':where(');
    if (start === -1) return rest;
    let depth = 0;
    let end = start;
    for (let index = start + ':where'.length; index < rest.length; index += 1) {
      if (rest[index] === '(') depth += 1;
      if (rest[index] === ')') depth -= 1;
      if (depth === 0) {
        end = index;
        break;
      }
    }
    rest = `${rest.slice(0, start)}${rest.slice(end + 1)}`;
  }
};
const splitSelectorList = (list) => {
  const selectors = [];
  let depth = 0;
  let current = '';
  for (const character of list) {
    if (character === '(') depth += 1;
    if (character === ')') depth -= 1;
    if (character === ',' && depth === 0) {
      selectors.push(current);
      current = '';
    } else {
      current += character;
    }
  }
  selectors.push(current);
  return selectors;
};
const heavyTableSelectors = [];
for (const match of css.matchAll(/(?:^|[{}])\s*([^{}@;]+)\{/g)) {
  for (const selector of splitSelectorList(match[1])) {
    if (!/au-table|data-table-/.test(selector)) continue;
    const rest = withoutWhere(selector.trim());
    if (!/^(?:\s|>|::[a-z-]+)*$/.test(rest)) heavyTableSelectors.push(selector.trim());
  }
}
if (heavyTableSelectors.length > 0) {
  throw new Error(
    `AC-9.TBP1: table selectors outside :where() have a type, class or attribute selector or a pseudo-class:\n- ${heavyTableSelectors.join('\n- ')}`,
  );
}
const stylesGzip = gzipSize(css);
if (stylesGzip > STYLES_GZIP_BUDGET) {
  throw new Error(
    `AC-9.TBP1: dist/styles.css is ${stylesGzip} B gzip, over the budget of ${STYLES_GZIP_BUDGET} B.`,
  );
}
console.log(`AC-9.TBP1: dist/styles.css ${stylesGzip} B gzip (budget ${STYLES_GZIP_BUDGET} B).`);

// AC-8.UT5 (package level): the prebuilt layers split the full file exactly (UT-D3).
const readBuilt = async (path) => {
  try {
    return await readFile(resolve(root, path), 'utf8');
  } catch {
    throw new Error(`AC-8.UT5: ${path} is missing. Run npm run build:styles first.`);
  }
};
const baseLayer = await readBuilt('dist/utilities/base.css');
const responsiveLayer = await readBuilt('dist/utilities/responsive.css');
const layerProblems = checkLayerSplit(utilities, baseLayer, responsiveLayer);
if (layerProblems.length > 0) throw new Error(layerProblems.join('\n'));

// AC-8.UT6 (package level): the class names of utilities.css are stable (UT-D5). A removed or renamed
// class fails; an added class needs a deliberate snapshot update:
// `node scripts/check-styles.mjs --update-utility-snapshot`.
const snapshotPath = resolve(root, 'tests/foundations/utility-classes.snapshot.txt');
const classNames = extractClassSelectors(utilities);
if (process.argv.includes('--update-utility-snapshot')) {
  await writeFile(snapshotPath, `${classNames.join('\n')}\n`, 'utf8');
  console.log(`Updated ${snapshotPath} (${classNames.length} classes).`);
}
let snapshotText;
try {
  snapshotText = await readFile(snapshotPath, 'utf8');
} catch {
  throw new Error(
    'AC-8.UT6: tests/foundations/utility-classes.snapshot.txt is missing. Run node scripts/check-styles.mjs --update-utility-snapshot.',
  );
}
const { removed, added } = compareClassSnapshot(classNames, snapshotText);
if (removed.length > 0 || added.length > 0) {
  throw new Error(
    `AC-8.UT6: the utility class names changed.${
      removed.length > 0
        ? `\nRemoved or renamed (a breaking change):\n- .${removed.join('\n- .')}`
        : ''
    }${
      added.length > 0
        ? `\nAdded (update the snapshot deliberately with --update-utility-snapshot):\n- .${added.join('\n- .')}`
        : ''
    }`,
  );
}

// AC-8.TK2 (package level): the alias rule redeclares the aliases at every theme root, so a subtree
// theme re-resolves them (TK-D3); the focus ring width and offset have one source (TK-D2).
const ALIAS_SELECTOR = ':where(:root, [data-aurora-theme])';
const requiredAliases = [
  '--aurora-focus-ring-color: var(--aurora-color-focus)',
  '--aurora-elevation-raised: var(--aurora-shadow-sm)',
  '--aurora-elevation-floating: var(--aurora-shadow-md)',
  '--aurora-elevation-overlay: var(--aurora-shadow-lg)',
  '--aurora-color-code-surface: var(--aurora-color-canvas)',
  '--aurora-color-code-text: var(--aurora-color-text)',
  '--aurora-color-code-border: var(--aurora-color-border)',
  '--aurora-color-code-muted: var(--aurora-color-text-muted)',
  '--aurora-font-family-code: var(--aurora-font-family-mono)',
  '--aurora-font-size-code: var(--aurora-font-size-sm)',
];
const aliasStart = css.indexOf(`${ALIAS_SELECTOR} {`);
const aliasBlock = aliasStart === -1 ? '' : css.slice(aliasStart, css.indexOf('}', aliasStart) + 1);
const missingAliases = requiredAliases.filter((declaration) => !aliasBlock.includes(declaration));
if (aliasStart === -1 || missingAliases.length > 0) {
  throw new Error(
    `AC-8.TK2: dist/styles.css must contain a "${ALIAS_SELECTOR}" rule with every alias declaration. Missing:\n- ${
      aliasStart === -1 ? ALIAS_SELECTOR : missingAliases.join('\n- ')
    }`,
  );
}
if (
  !css.includes('--aurora-focus-ring-width: 2px') ||
  !css.includes('--aurora-focus-ring-offset: 2px')
) {
  throw new Error(
    'AC-8.TK2: dist/styles.css must declare --aurora-focus-ring-width and --aurora-focus-ring-offset as 2px.',
  );
}
const defaultTheme = await readFile(resolve(root, 'src/foundations/themes/_default.scss'), 'utf8');
const stillDeclared = [
  '--aurora-focus-ring-width',
  '--aurora-focus-ring-offset',
  '--aurora-focus-ring-color',
].filter((name) => defaultTheme.includes(`${name}:`));
if (stillDeclared.length > 0) {
  throw new Error(
    `AC-8.TK2: src/foundations/themes/_default.scss must not declare ${stillDeclared.join(', ')} (one source: the token generators).`,
  );
}

console.log(
  'Public and utility stylesheets verified (semantic fonts, typography utilities, reduced motion and forced colors).',
);
