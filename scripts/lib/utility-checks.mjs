// Pure helpers behind `scripts/check-styles.mjs` (layer split, class-name snapshot) and
// `scripts/check-utility-size.mjs` (budgets). Spec: docs/specs/phase5-step8-foundations.md, section 9.
import { gzipSync } from 'node:zlib';

/** UT-D6: baseline (36,051 / 6,991 / 29,035 B gzip, measured when the layers landed) plus about 1.5 %. */
export const UTILITY_BUDGETS = Object.freeze({
  'utilities.css': 36_500,
  'utilities/base.css': 7_500,
  'utilities/responsive.css': 29_500,
});

/** Gzip size at level 9, as in the spec's measurements (M3). */
export function gzipSize(content) {
  return gzipSync(Buffer.from(content), { level: 9 }).length;
}

/** Splits expanded CSS into its top-level chunks (a rule or an at-rule block each). */
export function splitTopLevel(css) {
  const chunks = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < css.length; index += 1) {
    if (css[index] === '{') depth += 1;
    if (css[index] === '}') {
      depth -= 1;
      if (depth === 0) {
        chunks.push(css.slice(start, index + 1).trim());
        start = index + 1;
      }
    }
  }
  return chunks.filter(Boolean);
}

/**
 * AC-8.UT5: the full stylesheet equals base followed by responsive (joined by at most one newline),
 * base has no `@media`, and every rule of responsive is inside an `@media` block.
 */
export function checkLayerSplit(full, base, responsive) {
  const problems = [];
  if (full !== `${base}${responsive}` && full !== `${base}\n${responsive}`) {
    problems.push(
      'AC-8.UT5: dist/utilities.css must equal base.css followed by responsive.css (joined by at most one newline).',
    );
  }
  if (base.includes('@media')) {
    problems.push('AC-8.UT5: dist/utilities/base.css must contain no @media block.');
  }
  const outside = splitTopLevel(responsive).filter((chunk) => !chunk.startsWith('@media'));
  if (outside.length > 0) {
    problems.push(
      `AC-8.UT5: every rule in dist/utilities/responsive.css must be inside an @media block (found ${outside.length} outside, first: ${outside[0].split('{')[0].trim()}).`,
    );
  }
  return problems;
}

/** The sorted, unique class names used in the selectors of expanded CSS (declarations are ignored). */
export function extractClassSelectors(css) {
  const names = new Set();
  let segmentStart = 0;
  for (let index = 0; index < css.length; index += 1) {
    const char = css[index];
    if (char === '{' || char === '}' || char === ';') {
      if (char === '{') {
        const selector = css.slice(segmentStart, index).trim();
        if (!selector.startsWith('@')) {
          for (const match of selector.matchAll(/\.((?:\\.|[\w-])+)/g)) names.add(match[1]);
        }
      }
      segmentStart = index + 1;
    }
  }
  return [...names].sort();
}

/** AC-8.UT6: compares the extracted class names with the committed snapshot text. */
export function compareClassSnapshot(actual, snapshotText) {
  const expected = snapshotText.split('\n').filter(Boolean);
  const actualSet = new Set(actual);
  const expectedSet = new Set(expected);
  return {
    removed: expected.filter((name) => !actualSet.has(name)),
    added: actual.filter((name) => !expectedSet.has(name)),
  };
}

/** AC-8.UT7: the files whose gzip size is above their budget. */
export function findBudgetOverruns(sizes, budgets = UTILITY_BUDGETS) {
  return Object.entries(sizes)
    .filter(([file, size]) => size > budgets[file])
    .map(([file, size]) => ({ file, size, budget: budgets[file] }));
}
