import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sass from 'sass';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = resolve(root, 'dist');
const tokenSource = JSON.parse(
  await readFile(resolve(root, 'src/foundations/tokens/tokens.json'), 'utf8'),
);

await mkdir(dist, { recursive: true });
await cp(resolve(root, 'src/scss'), resolve(dist, 'scss'), { recursive: true });
await cp(resolve(root, 'src/foundations'), resolve(dist, 'foundations'), {
  recursive: true,
  filter: (source) =>
    source.endsWith('.scss') ||
    !source.includes('.'),
});

const builds = [
  ['src/styles/global.scss', 'dist/styles.css'],
  ['src/styles/themes/glass.scss', 'dist/themes/glass.css'],
  ['src/styles/themes/minimal.scss', 'dist/themes/minimal.css'],
  ['src/styles/utilities.scss', 'dist/utilities.css'],
];

for (const [input, output] of builds) {
  const result = sass.compile(resolve(root, input), { style: 'expanded' });
  const outputPath = resolve(root, output);
  await mkdir(dirname(outputPath), { recursive: true });
  await writeFile(outputPath, result.css, 'utf8');
  console.log(`Built ${output}`);
}

const names = {
  spacing: 'SPACING', widths: 'WIDTHS', radii: 'RADII', fontSizes: 'FONT_SIZES',
  fontWeights: 'FONT_WEIGHTS', lineHeights: 'LINE_HEIGHTS',
  fontFamilies: 'FONT_FAMILIES', letterSpacings: 'LETTER_SPACINGS', shadows: 'SHADOWS',
  motionDurations: 'MOTION_DURATIONS', motionEasings: 'MOTION_EASINGS',
  breakpoints: 'BREAKPOINTS', zIndex: 'Z_INDEX',
};
const typeNames = {
  spacing: 'SpacingToken', widths: 'WidthToken', radii: 'RadiusToken',
  fontSizes: 'FontSizeToken', fontWeights: 'FontWeightToken', lineHeights: 'LineHeightToken',
  fontFamilies: 'FontFamilyToken', letterSpacings: 'LetterSpacingToken', shadows: 'ShadowToken', motionDurations: 'MotionDurationToken',
  motionEasings: 'MotionEasingToken', breakpoints: 'BreakpointToken', zIndex: 'ZIndexToken',
};
const jsLines = [];
const cjsLines = [];
const declarationLines = [];
for (const [key, values] of Object.entries(tokenSource)) {
  const name = names[key];
  jsLines.push(`export const ${name} = Object.freeze(${JSON.stringify(values, null, 2)});`, '');
  cjsLines.push(`exports.${name} = Object.freeze(${JSON.stringify(values, null, 2)});`, '');
  const fields = Object.entries(values)
    .map(([token, value]) => {
      const property = /^[A-Za-z_$][\w$]*$/.test(token) ? token : JSON.stringify(token);
      return `  readonly ${property}: ${JSON.stringify(value)};`;
    })
    .join('\n');
  declarationLines.push(`export declare const ${name}: {\n${fields}\n};`);
  declarationLines.push(`export type ${typeNames[key]} = keyof typeof ${name};`, '');
}
jsLines.push(`export const SIZES = Object.freeze({\n  extraSmall: SPACING.extraSmall,\n  small: SPACING.small,\n  medium: SPACING.medium,\n  large: SPACING.large,\n  extraLarge: SPACING.extraLarge,\n  doubleExtraLarge: SPACING.doubleExtraLarge\n});`, '');
cjsLines.push('exports.SIZES = Object.freeze({ extraSmall: exports.SPACING.extraSmall, small: exports.SPACING.small, medium: exports.SPACING.medium, large: exports.SPACING.large, extraLarge: exports.SPACING.extraLarge, doubleExtraLarge: exports.SPACING.doubleExtraLarge });', '');
declarationLines.push('export declare const SIZES: { readonly extraSmall: typeof SPACING.extraSmall; readonly small: typeof SPACING.small; readonly medium: typeof SPACING.medium; readonly large: typeof SPACING.large; readonly extraLarge: typeof SPACING.extraLarge; readonly doubleExtraLarge: typeof SPACING.doubleExtraLarge; };');
declarationLines.push('export type SizeToken = keyof typeof SIZES;', '');
await writeFile(resolve(dist, 'tokens.mjs'), `${jsLines.join('\n')}\n`, 'utf8');
await writeFile(resolve(dist, 'tokens.cjs'), `${cjsLines.join('\n')}\n`, 'utf8');
await writeFile(resolve(dist, 'tokens.d.ts'), `${declarationLines.join('\n')}\n`, 'utf8');

const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
if (!manifest.files?.includes('dist/')) {
  throw new Error('Package allowlist must include dist/ to publish Sass and CSS assets.');
}
