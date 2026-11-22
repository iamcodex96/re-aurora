import { access, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const configDir = resolve(root, '.storybook');
const mainPath = resolve(configDir, 'main.ts');
const previewPath = resolve(configDir, 'preview.ts');
const registrationPath = resolve(configDir, 'register-components.mjs');
const previewHeadPath = resolve(configDir, 'preview-head.html');
const typographyStoryPath = resolve(root, 'stories/Foundations/Typography.stories.ts');
const typographyStylesPath = resolve(root, 'stories/Foundations/Typography.scss');
const cardStoryPath = resolve(
  root,
  'src/components/data-display/au-card/stories/au-card.stories.ts',
);
const constantsStoryPath = resolve(root, 'stories/Foundations/Constants.stories.ts');
const constantsStylesPath = resolve(root, 'stories/Foundations/Constants.scss');
const responsiveStoryPath = resolve(root, 'stories/Foundations/Responsive.stories.ts');
const responsiveStylesPath = resolve(root, 'stories/Foundations/Responsive.scss');
const bordersStoryPath = resolve(root, 'stories/Foundations/Borders.stories.ts');
const bordersStylesPath = resolve(root, 'stories/Foundations/Borders.scss');
const interactionsStoryPath = resolve(root, 'stories/Foundations/Interactions.stories.ts');
const interactionsStylesPath = resolve(root, 'stories/Foundations/Interactions.scss');
const errors = [];

async function readRequired(path, label) {
  try {
    return await readFile(path, 'utf8');
  } catch {
    errors.push(`${label} is missing. Run npm run repair:storybook-config, then rebuild.`);
    return '';
  }
}

const main = await readRequired(mainPath, '.storybook/main.ts');
const preview = await readRequired(previewPath, '.storybook/preview.ts');
const registration = await readRequired(registrationPath, '.storybook/register-components.mjs');
const previewHead = await readRequired(previewHeadPath, '.storybook/preview-head.html');
const typographyStory = await readRequired(
  typographyStoryPath,
  'Foundations/Typography.stories.ts',
);
const typographyStyles = await readRequired(typographyStylesPath, 'Foundations/Typography.scss');
const cardStory = await readRequired(cardStoryPath, 'Data Display/Card.stories.ts');
const constantsStory = await readRequired(constantsStoryPath, 'Foundations/Constants.stories.ts');
const constantsStyles = await readRequired(constantsStylesPath, 'Foundations/Constants.scss');
const responsiveStory = await readRequired(
  responsiveStoryPath,
  'Foundations/Responsive.stories.ts',
);
const responsiveStyles = await readRequired(responsiveStylesPath, 'Foundations/Responsive.scss');
const bordersStory = await readRequired(bordersStoryPath, 'Foundations/Borders.stories.ts');
const bordersStyles = await readRequired(bordersStylesPath, 'Foundations/Borders.scss');
const interactionsStory = await readRequired(
  interactionsStoryPath,
  'Foundations/Interactions.stories.ts',
);
const interactionsStyles = await readRequired(
  interactionsStylesPath,
  'Foundations/Interactions.scss',
);

if (main && /docs\s*:\s*\{[^}]*autodocs\s*:/.test(main)) {
  errors.push(
    '.storybook/main.ts contains the obsolete docs.autodocs option. Enable Autodocs through tags in preview.ts.',
  );
}
if (main && !main.includes('@storybook/web-components-vite')) {
  errors.push('.storybook/main.ts must use @storybook/web-components-vite.');
}
if (main && !main.includes('../src/**/*.stories.')) {
  errors.push('.storybook/main.ts must discover stories under src/.');
}
if (
  previewHead &&
  (!previewHead.includes('family=Lato') || !previewHead.includes('family=Montserrat'))
) {
  errors.push(
    '.storybook/preview-head.html must load the Lato and Montserrat font families for typography specimens.',
  );
}
if (
  typographyStory &&
  (!typographyStory.includes('font-heading') ||
    !typographyStory.includes('font-description') ||
    !typographyStory.includes('font-small'))
) {
  errors.push(
    'The Typography Storybook story must demonstrate the heading, description and small-text family roles.',
  );
}
if (typographyStory && !typographyStory.includes('<au-card')) {
  errors.push(
    'The Typography story must use the public au-card component for its content surfaces.',
  );
}
if (
  cardStory &&
  (!cardStory.includes("title: 'Data Display/Card'") ||
    !cardStory.includes('slot=\"header\"') ||
    !cardStory.includes('slot=\"footer\"'))
) {
  errors.push(
    'The Card story must document the public component and its header/footer composition slots.',
  );
}
if (
  constantsStory &&
  (!constantsStory.includes("title: 'Foundations/Constants'") ||
    !constantsStory.includes('export const CoreScales') ||
    !constantsStory.includes('export const Layout') ||
    !constantsStory.includes('export const Appearance'))
) {
  errors.push(
    'The Constants Storybook catalogue must document core scales, layout and appearance constants.',
  );
}
if (
  constantsStory &&
  (!constantsStory.includes('SIZE') ||
    !constantsStory.includes('valueBadges(PADDING, spacingPresetValue)') ||
    !constantsStory.includes('valueBadges(MARGIN, spacingPresetValue)') ||
    !constantsStory.includes('valueBadges(GAP, spacingPresetValue)') ||
    !constantsStory.includes('constant-size-comparison') ||
    !constantsStory.includes('ALIGNMENT') ||
    !constantsStory.includes('JUSTIFICATION') ||
    !constantsStory.includes('ORIENTATION') ||
    !constantsStory.includes('POSITION') ||
    !constantsStory.includes('PLACEMENT') ||
    !constantsStory.includes('COLOR') ||
    !constantsStory.includes('RADIUS') ||
    !constantsStory.includes('ELEVATION'))
) {
  errors.push(
    'The Constants story must visually cover every shared constant family and every spacing preset.',
  );
}
if (
  constantsStyles &&
  (!constantsStyles.includes('.constant-spacing-reference-grid') ||
    !constantsStyles.includes('.constant-spacing-preview__surface') ||
    !constantsStyles.includes('.constant-spacing-preview--margin') ||
    !constantsStyles.includes('.constant-spacing-preview--gap') ||
    !constantsStyles.includes('.constant-preset-list') ||
    !constantsStyles.includes('.constant-layout-row') ||
    !constantsStyles.includes('.constant-radius-sample') ||
    !constantsStyles.includes('.constant-elevation-sample'))
) {
  errors.push(
    'The Constants story stylesheet must define contained padding, margin and gap previews, layout and appearance specimens.',
  );
}
if (
  responsiveStory &&
  (!responsiveStory.includes("title: 'Foundations/Responsive'") ||
    !responsiveStory.includes('BREAKPOINTS') ||
    !responsiveStory.includes('p-md-6') ||
    !responsiveStory.includes('row-cols-lg-3') ||
    !responsiveStory.includes('justify-content-md-between') ||
    !responsiveStory.includes("className: 'p-6'") ||
    !responsiveStory.includes("className: 'mx-auto'") ||
    !responsiveStory.includes("className: 'gap-3'") ||
    !responsiveStory.includes('responsive-story__utility-grid') ||
    !responsiveStory.includes('spacingPreview(example.preview, example.className)'))
) {
  errors.push(
    'The Responsive story must demonstrate breakpoint tokens, contained spacing utilities and responsive grid/flex composition.',
  );
}
if (responsiveStory && !responsiveStory.includes("import './Responsive.scss'")) {
  errors.push('The Responsive story must import its own stylesheet.');
}
if (
  responsiveStyles &&
  (!responsiveStyles.includes('.responsive-story__breakpoints') ||
    !responsiveStyles.includes('.responsive-story__utility-grid') ||
    !responsiveStyles.includes('.responsive-story__spacing-stage') ||
    !responsiveStyles.includes('media-breakpoint-down(md)'))
) {
  errors.push(
    'The Responsive story stylesheet must define breakpoint specimens and the three-column contained utility preview grid.',
  );
}
if (
  bordersStory &&
  (!bordersStory.includes("title: 'Foundations/Borders'") ||
    !bordersStory.includes('BORDER_WIDTHS') ||
    !bordersStory.includes('BORDER_STYLES') ||
    !bordersStory.includes('COLORS') ||
    !bordersStory.includes('border-md-3') ||
    !bordersStory.includes('rounded-lg'))
) {
  errors.push(
    'The Borders story must cover width, style, semantic color, radius and responsive border utilities.',
  );
}
if (bordersStory && !bordersStory.includes("import './Borders.scss'")) {
  errors.push('The Borders story must import its own stylesheet.');
}
if (
  bordersStyles &&
  (!bordersStyles.includes('.border-foundation__grid') ||
    !bordersStyles.includes('repeat(3, minmax(0, 1fr))') ||
    !bordersStyles.includes('max-width: 36rem'))
) {
  errors.push('The Borders stylesheet must define a responsive grid capped at three columns.');
}
if (
  interactionsStory &&
  (!interactionsStory.includes("title: 'Foundations/Interactions'") ||
    !interactionsStory.includes('aria-pressed') ||
    !interactionsStory.includes('aria-invalid') ||
    !interactionsStory.includes('--aurora-focus-ring-width'))
) {
  errors.push(
    'The Interactions story must demonstrate focus, selected, invalid, disabled and themeable state contracts.',
  );
}
if (interactionsStory && !interactionsStory.includes("import './Interactions.scss'")) {
  errors.push('The Interactions story must import its own stylesheet.');
}
if (
  interactionsStyles &&
  (!interactionsStyles.includes('interactions.focus-ring') ||
    !interactionsStyles.includes('interactions.disabled-state') ||
    !interactionsStyles.includes('repeat(3, minmax(0, 1fr))'))
) {
  errors.push(
    'The Interactions stylesheet must use shared mixins and a three-column maximum grid.',
  );
}
if (typographyStory && !typographyStory.includes("import './Typography.scss'")) {
  errors.push(
    'The Typography story must import its own stylesheet so specimens remain styled in the preview iframe.',
  );
}
if (typographyStyles && !typographyStyles.includes('.type-role-grid')) {
  errors.push('The Typography stylesheet must define the role specimen layout.');
}
if (preview && !preview.includes("import './register-components.mjs'")) {
  errors.push(".storybook/preview.ts must import './register-components.mjs'.");
}
if (preview && !preview.includes('../dist/styles.css')) {
  errors.push(
    '.storybook/preview.ts must load the public consumer stylesheet from dist/styles.css.',
  );
}
if (preview && !preview.includes('../dist/utilities.css')) {
  errors.push(
    '.storybook/preview.ts must load dist/utilities.css so foundation utility stories render as documented.',
  );
}
if (preview && !preview.includes('../dist/themes/glass.css')) {
  errors.push('.storybook/preview.ts must load the built glass theme stylesheet.');
}
if (preview && !preview.includes('../dist/themes/minimal.css')) {
  errors.push('.storybook/preview.ts must load the built minimal theme stylesheet.');
}
if (preview && !/tags\s*:\s*\[['"]autodocs['"]\]/.test(preview)) {
  errors.push(".storybook/preview.ts must enable Autodocs through tags: ['autodocs'].");
}

const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const expectedImports = Object.values(packageJson.exports ?? {})
  .filter(
    (entry) =>
      typeof entry === 'object' &&
      typeof entry.import === 'string' &&
      entry.import.startsWith('./dist/components/'),
  )
  .map((entry) => `../${entry.import.slice(2)}`);
for (const expectedImport of expectedImports) {
  if (!registration.includes(expectedImport)) {
    errors.push(
      `Generated Storybook registration is missing ${expectedImport}. Rebuild the library.`,
    );
  }
}

for (const stylesheet of [
  'dist/styles.css',
  'dist/utilities.css',
  'dist/themes/glass.css',
  'dist/themes/minimal.css',
]) {
  try {
    await access(resolve(root, stylesheet));
  } catch {
    errors.push(
      `Built Storybook stylesheet is missing: ${stylesheet}. Run npm run build:lib first.`,
    );
  }
}

try {
  const globalCss = await readFile(resolve(root, 'dist/styles.css'), 'utf8');
  const utilityCss = await readFile(resolve(root, 'dist/utilities.css'), 'utf8');
  for (const requiredRule of [
    '--aurora-color-surface',
    '--aurora-motion-duration-long',
    '--aurora-font-family-heading',
    '--aurora-font-family-description',
    '--aurora-font-family-small',
    '@media (prefers-reduced-motion: reduce)',
    '@media (forced-colors: active)',
    'CanvasText',
  ]) {
    if (!globalCss.includes(requiredRule)) {
      errors.push(`dist/styles.css is missing required foundations rule: ${requiredRule}`);
    }
  }
  for (const requiredUtility of [
    '.font-heading',
    '.font-description',
    '.font-small',
    '.p-6',
    '.p-md-6',
    '.d-md-flex',
    '.w-md-50',
    '.text-lg-center',
    '.bg-md-surface',
    '.position-lg-relative',
    '.flex-md-grow-1',
    '.col-md-6',
    '.border',
    '.border-2',
    '.border-top',
    '.border-dashed',
    '.border-md-3',
    '.border-md-top-0',
    '.rounded-lg',
    '.border',
    '.border-2',
    '.border-top',
    '.border-dashed',
    '.border-md-3',
    '.border-md-top-0',
    '.rounded-lg',
  ]) {
    if (!utilityCss.includes(requiredUtility)) {
      errors.push(`dist/utilities.css is missing required responsive utility: ${requiredUtility}`);
    }
  }
} catch {
  // The missing asset is already reported above.
}

if (errors.length) {
  console.error('Storybook configuration check failed:\n- ' + errors.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(
    `Storybook configuration verified (${expectedImports.length} component registrations).`,
  );
}
