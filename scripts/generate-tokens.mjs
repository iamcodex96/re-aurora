import { readFile, writeFile, mkdir, rm } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const sourcePath = resolve(root, 'src/foundations/tokens/tokens.json');
const source = JSON.parse(await readFile(sourcePath, 'utf8'));
const checkOnly = process.argv.includes('--check');

const expectedTokenGroups = [
  'spacing',
  'spacingScale',
  'widths',
  'radii',
  'borderWidths',
  'borderStyles',
  'fontSizes',
  'fontWeights',
  'lineHeights',
  'fontFamilies',
  'letterSpacings',
  'shadows',
  'motionDurations',
  'motionEasings',
  'breakpoints',
  'zIndex',
  'focusRing',
  'elevation',
  'codeSurface',
  'codeFont',
];
for (const group of expectedTokenGroups) {
  const values = source[group];
  if (
    !values ||
    typeof values !== 'object' ||
    Array.isArray(values) ||
    Object.keys(values).length === 0
  ) {
    throw new Error(`Token group "${group}" must be a non-empty object.`);
  }
  for (const [name, value] of Object.entries(values)) {
    if (!/^[a-z0-9][a-zA-Z0-9]*$/.test(name)) {
      throw new Error(`Invalid token name "${group}.${name}".`);
    }
    if (!['string', 'number'].includes(typeof value) || String(value).trim() === '') {
      throw new Error(`Invalid value for token "${group}.${name}".`);
    }
  }
}
const unexpectedGroups = Object.keys(source).filter(
  (group) => !expectedTokenGroups.includes(group),
);
if (unexpectedGroups.length > 0) {
  throw new Error(`Unknown token groups: ${unexpectedGroups.join(', ')}.`);
}

const expectedBreakpoints = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
const breakpointNames = Object.keys(source.breakpoints);
if (breakpointNames.join(',') !== expectedBreakpoints.join(',')) {
  throw new Error(`Breakpoints must be ordered as ${expectedBreakpoints.join(', ')}.`);
}
if (source.breakpoints.xs !== 0) throw new Error('The xs breakpoint must start at 0.');
let previousBreakpoint = -1;
for (const [name, value] of Object.entries(source.breakpoints)) {
  const isZero = name === 'xs' && value === 0;
  const isPixelValue = typeof value === 'string' && /^\d+(?:\.\d+)?px$/.test(value);
  const parsed = isZero ? 0 : isPixelValue ? Number.parseFloat(value) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed <= previousBreakpoint) {
    throw new Error(`Breakpoint ${name} must be 0 for xs or a strictly increasing px value.`);
  }
  previousBreakpoint = parsed;
}

const spacingScaleKeys = Object.keys(source.spacingScale);
const expectedSpacingScaleKeys = Array.from({ length: 11 }, (_, index) => String(index));
if (spacingScaleKeys.join(',') !== expectedSpacingScaleKeys.join(',')) {
  throw new Error('The numeric spacing scale must define ordered steps from 0 through 10.');
}
if (source.spacingScale['0'] !== '0') throw new Error('Spacing utility step 0 must equal 0.');

// Alias groups name other tokens: an elevation names a `shadows` key, the code font names a
// `fontFamilies` and a `fontSizes` key. A code surface names an `--aurora-color-*` suffix, which the
// themes (not this file) define.
for (const [role, shadow] of Object.entries(source.elevation)) {
  if (!Object.hasOwn(source.shadows, shadow)) {
    throw new Error(`Elevation "${role}" names the unknown shadow "${shadow}".`);
  }
}
if (!Object.hasOwn(source.fontFamilies, source.codeFont.family)) {
  throw new Error(`The code font family "${source.codeFont.family}" is not a fontFamilies key.`);
}
if (!Object.hasOwn(source.fontSizes, source.codeFont.size)) {
  throw new Error(`The code font size "${source.codeFont.size}" is not a fontSizes key.`);
}

const sassNames = {
  spacing: 'spacing',
  spacingScale: 'spacing-scale',
  widths: 'widths',
  radii: 'radii',
  borderWidths: 'border-widths',
  borderStyles: 'border-styles',
  fontSizes: 'font-sizes',
  fontWeights: 'font-weights',
  lineHeights: 'line-heights',
  fontFamilies: 'font-families',
  letterSpacings: 'letter-spacings',
  shadows: 'shadows',
  motionDurations: 'motion-durations',
  motionEasings: 'motion-easings',
  breakpoints: 'breakpoints',
  zIndex: 'z-index',
  focusRing: 'focus-ring',
  // `$elevation` is already the semantic constants vocabulary forwarded beside this config.
  elevation: 'elevation-roles',
  codeSurface: 'code-surface',
  codeFont: 'code-font',
};
const tsNames = {
  spacing: 'SPACING',
  spacingScale: 'SPACING_SCALE',
  widths: 'WIDTHS',
  radii: 'RADII',
  borderWidths: 'BORDER_WIDTHS',
  borderStyles: 'BORDER_STYLES',
  fontSizes: 'FONT_SIZES',
  fontWeights: 'FONT_WEIGHTS',
  lineHeights: 'LINE_HEIGHTS',
  fontFamilies: 'FONT_FAMILIES',
  letterSpacings: 'LETTER_SPACINGS',
  shadows: 'SHADOWS',
  motionDurations: 'MOTION_DURATIONS',
  motionEasings: 'MOTION_EASINGS',
  breakpoints: 'BREAKPOINTS',
  zIndex: 'Z_INDEX',
  focusRing: 'FOCUS_RING',
  elevation: 'ELEVATION_ROLES',
  codeSurface: 'CODE_SURFACE',
  codeFont: 'CODE_FONT',
};
const typeNames = {
  spacing: 'SpacingToken',
  spacingScale: 'SpacingScaleToken',
  widths: 'WidthToken',
  radii: 'RadiusToken',
  borderWidths: 'BorderWidthToken',
  borderStyles: 'BorderStyleToken',
  fontSizes: 'FontSizeToken',
  fontWeights: 'FontWeightToken',
  lineHeights: 'LineHeightToken',
  fontFamilies: 'FontFamilyToken',
  letterSpacings: 'LetterSpacingToken',
  shadows: 'ShadowToken',
  motionDurations: 'MotionDurationToken',
  motionEasings: 'MotionEasingToken',
  breakpoints: 'BreakpointToken',
  zIndex: 'ZIndexToken',
  focusRing: 'FocusRingToken',
  elevation: 'ElevationRoleToken',
  codeSurface: 'CodeSurfaceToken',
  codeFont: 'CodeFontToken',
};

function sassValue(value, group) {
  // Font-family stacks are comma-separated CSS values. Quote them in Sass maps
  // so their commas remain part of one map value instead of becoming entries.
  if (group === 'fontFamilies' && typeof value === 'string') return JSON.stringify(value);
  return String(value);
}

function sassKey(name) {
  return /^[0-9]/.test(name) ? `\"${name}\"` : name;
}

const sassLines = [
  '// Generated from tokens.json. Do not edit this file directly.',
  '// Consumers may override these maps using Sass @use ... with (...).',
  '',
];
for (const [key, values] of Object.entries(source)) {
  const pairs = Object.entries(values)
    .map(([name, value]) => `  ${sassKey(name)}: ${sassValue(value, key)}`)
    .join(',\n');
  sassLines.push(`$${sassNames[key]}: (\n${pairs}\n) !default;`, '');
}
sassLines.push(
  `$typography: (\n  families: $font-families,\n  sizes: $font-sizes,\n  weights: $font-weights,\n  line-heights: $line-heights,\n  letter-spacings: $letter-spacings\n);`,
  '',
);
sassLines.push(
  `$spacing-utility-aliases: (\n  extraSmall: xs,\n  small: s,\n  medium: m,\n  large: l,\n  extraLarge: xl,\n  doubleExtraLarge: '2xl'\n) !default;`,
  '',
);

const jsLines = ['// Generated from tokens.json. Do not edit this file directly.', ''];
const declarationLines = ['// Generated from tokens.json. Do not edit this file directly.', ''];
for (const [key, values] of Object.entries(source)) {
  jsLines.push(
    `export const ${tsNames[key]} = Object.freeze(${JSON.stringify(values, null, 2)});`,
    '',
  );
  const declarationProperties = Object.entries(values)
    .map(([name, value]) => `  readonly ${JSON.stringify(name)}: ${JSON.stringify(value)};`)
    .join('\n');
  declarationLines.push(
    `export declare const ${tsNames[key]}: Readonly<{\n${declarationProperties}\n}>;`,
  );
  declarationLines.push(`export type ${typeNames[key]} = keyof typeof ${tsNames[key]};`, '');
}
jsLines.push(
  `/** @deprecated Use SIZE for semantic component sizes, or SPACING for CSS dimensions. */\nexport const SIZES = Object.freeze({\n  extraSmall: SPACING.extraSmall,\n  small: SPACING.small,\n  medium: SPACING.medium,\n  large: SPACING.large,\n  extraLarge: SPACING.extraLarge,\n  doubleExtraLarge: SPACING.doubleExtraLarge,\n});`,
  '',
);
declarationLines.push(
  '/** @deprecated Use SIZE for semantic component sizes, or SPACING for CSS dimensions. */',
);
declarationLines.push(
  'export declare const SIZES: Readonly<{\n  readonly extraSmall: typeof SPACING.extraSmall;\n  readonly small: typeof SPACING.small;\n  readonly medium: typeof SPACING.medium;\n  readonly large: typeof SPACING.large;\n  readonly extraLarge: typeof SPACING.extraLarge;\n  readonly doubleExtraLarge: typeof SPACING.doubleExtraLarge;\n}>;',
);
declarationLines.push('export type SizeToken = keyof typeof SIZES;', '');

const generated = [
  [resolve(root, 'src/foundations/tokens/_config.scss'), sassLines.join('\n')],
  [resolve(root, 'src/foundations/tokens/tokens.generated.mjs'), jsLines.join('\n')],
  [resolve(root, 'src/foundations/tokens/tokens.generated.d.mts'), declarationLines.join('\n')],
];

const obsoleteTypeScriptRuntime = resolve(root, 'src/foundations/tokens/tokens.generated.ts');
let obsoleteRuntimeExists = false;
try {
  await readFile(obsoleteTypeScriptRuntime, 'utf8');
  obsoleteRuntimeExists = true;
} catch {}

let hasChanges = obsoleteRuntimeExists;
for (const [path, content] of generated) {
  let existing = '';
  try {
    existing = await readFile(path, 'utf8');
  } catch {}
  if (existing !== content) {
    hasChanges = true;
    if (!checkOnly) {
      await mkdir(dirname(path), { recursive: true });
      await writeFile(path, content, 'utf8');
      console.log(`Generated ${path.replace(root + '/', '')}`);
    }
  }
}

if (!checkOnly && obsoleteRuntimeExists) {
  await rm(obsoleteTypeScriptRuntime, { force: true });
  console.log('Removed obsolete src/foundations/tokens/tokens.generated.ts');
}

if (checkOnly && hasChanges) {
  console.error('Generated token files are out of date. Run npm run tokens:generate.');
  process.exitCode = 1;
} else if (checkOnly) {
  console.log('Generated token files are up to date.');
}
