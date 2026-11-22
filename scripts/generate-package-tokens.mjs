import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const outputDirectory = resolve(root, 'dist');
const runtimeSources = [
  resolve(root, 'src/foundations/tokens/tokens.generated.mjs'),
  resolve(root, 'src/foundations/constants/constants.generated.mjs'),
];
const declarationSources = [
  resolve(root, 'src/foundations/tokens/tokens.generated.d.mts'),
  resolve(root, 'src/foundations/constants/constants.generated.d.mts'),
];

const runtimeModules = await Promise.all(
  runtimeSources.map((source) => import(pathToFileURL(source).href)),
);
const exports = Object.assign({}, ...runtimeModules.map((module) => ({ ...module })));
const names = Object.keys(exports).sort();
if (names.length === 0) throw new Error('No token exports were generated.');

const esm = [
  '// Generated package entrypoint. Do not edit directly.',
  ...names.map((name) => `export const ${name} = Object.freeze(${JSON.stringify(exports[name])});`),
  '',
].join('\n');

const cjs = [
  '// Generated package entrypoint. Do not edit directly.',
  "'use strict';",
  'module.exports = {',
  ...names.map(
    (name) => `  ${JSON.stringify(name)}: Object.freeze(${JSON.stringify(exports[name])}),`,
  ),
  '};',
  '',
].join('\n');

const declarations = (
  await Promise.all(declarationSources.map((source) => readFile(source, 'utf8')))
).join('\n');
const requiredValues = [
  'SPACING',
  'SPACING_SCALE',
  'WIDTHS',
  'RADII',
  'FONT_SIZES',
  'FONT_FAMILIES',
  'FONT_WEIGHTS',
  'LINE_HEIGHTS',
  'LETTER_SPACINGS',
  'SHADOWS',
  'MOTION_DURATIONS',
  'MOTION_EASINGS',
  'BREAKPOINTS',
  'Z_INDEX',
  'BORDER_WIDTHS',
  'BORDER_STYLES',
  'SIZES',
  'SIZE',
  'PADDING',
  'MARGIN',
  'GAP',
  'ALIGNMENT',
  'JUSTIFICATION',
  'ORIENTATION',
  'POSITION',
  'PLACEMENT',
  'COLOR',
  'COLORS',
  'RADIUS',
  'ELEVATION',
];
const requiredTypes = [
  'SpacingToken',
  'SpacingScaleToken',
  'WidthToken',
  'RadiusToken',
  'FontSizeToken',
  'FontFamilyToken',
  'FontWeightToken',
  'LineHeightToken',
  'LetterSpacingToken',
  'ShadowToken',
  'MotionDurationToken',
  'MotionEasingToken',
  'BreakpointToken',
  'ZIndexToken',
  'BorderWidthToken',
  'BorderStyleToken',
  'Size',
  'Padding',
  'Margin',
  'Gap',
  'Alignment',
  'Justification',
  'Orientation',
  'Position',
  'Placement',
  'Color',
  'Colors',
  'Radius',
  'Elevation',
];
for (const name of requiredValues) {
  if (!Object.hasOwn(exports, name))
    throw new Error(`Generated token package is missing runtime export: ${name}`);
}
for (const name of requiredTypes) {
  if (!new RegExp(`\\b${name}\\b`).test(declarations)) {
    throw new Error(`Generated token package is missing TypeScript declaration: ${name}`);
  }
}

await mkdir(outputDirectory, { recursive: true });
for (const [filename, content] of [
  ['tokens.mjs', esm],
  ['tokens.cjs', cjs],
  ['tokens.d.ts', `// Generated package declarations. Do not edit directly.\n${declarations}`],
]) {
  await writeFile(resolve(outputDirectory, filename), content, 'utf8');
  console.log(`Generated dist/${filename} (${names.length} runtime exports).`);
}
