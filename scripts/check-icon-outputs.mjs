import { access, readFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const failures = [];
const iconExport = manifest.exports?.['./icons'];
if (
  iconExport?.types !== './dist/icons/index.d.ts' ||
  iconExport?.import !== './dist/icons/index.js'
) {
  failures.push("The './icons' export must expose dist/icons/index.js and its declarations.");
}
// The only icon subpaths besides './icons': the separate, data-only mdi map (AC-8.MD6) and the opt-in
// autoload (AC-8.IC11).
const publicIconSubpaths = new Set(['./icons/mdi', './icons/autoload']);
const extraIconExports = Object.keys(manifest.exports ?? {}).filter(
  (key) => key.startsWith('./icons/') && !publicIconSubpaths.has(key),
);
if (extraIconExports.length)
  failures.push(
    `Individual icon export subpaths must not be generated: ${extraIconExports.join(', ')}`,
  );
// AC-8.MD6: './icons/mdi' resolves with types, and its emitted module carries no names object.
const mdiExport = manifest.exports?.['./icons/mdi'];
if (
  mdiExport?.types !== './dist/icons/foundations/icons/mdi-map.d.ts' ||
  mdiExport?.import !== './dist/icons/foundations/icons/mdi-map.js'
) {
  failures.push(
    "AC-8.MD6: the './icons/mdi' export must expose dist/icons/foundations/icons/mdi-map.js and its declarations.",
  );
}
try {
  const mdiModule = await readFile(
    resolve(root, 'dist/icons/foundations/icons/mdi-map.js'),
    'utf8',
  );
  // `zodiac-virgo` is a key of the ICONS names object and of Lucide's import map.
  if (mdiModule.includes('zodiac-virgo'))
    failures.push('AC-8.MD6: the emitted mdi map contains the ICONS names object (zodiac-virgo).');
  if (/^\s*(import|export)\b[^\n]*\bfrom\b/m.test(mdiModule) || /\bimport\s*\(/.test(mdiModule))
    failures.push('AC-8.MD6: the emitted mdi map must have no import.');
  const indexModule = await readFile(
    resolve(root, 'dist/icons/foundations/icons/index.js'),
    'utf8',
  );
  if (indexModule.includes('mdi-map'))
    failures.push('AC-8.MD6: the ./icons entry must not import the mdi map.');
  await access(resolve(root, 'dist/icons/foundations/icons/mdi-map.d.ts'));
} catch {
  failures.push('AC-8.MD6: the emitted mdi map (js and declarations) is missing.');
}
// AC-8.IC11: './icons/autoload' resolves with types, and the './icons' entry module never imports it (or
// the Lucide dynamic import map that it installs).
const autoloadExport = manifest.exports?.['./icons/autoload'];
if (
  autoloadExport?.types !== './dist/icons/foundations/icons/autoload.d.ts' ||
  autoloadExport?.import !== './dist/icons/foundations/icons/autoload.js'
) {
  failures.push(
    "AC-8.IC11: the './icons/autoload' export must expose dist/icons/foundations/icons/autoload.js and its declarations.",
  );
}
try {
  await access(resolve(root, 'dist/icons/foundations/icons/autoload.js'));
  await access(resolve(root, 'dist/icons/foundations/icons/autoload.d.ts'));
  const iconsEntry = await readFile(resolve(root, 'dist/icons/foundations/icons/index.js'), 'utf8');
  if (/autoload|@lucide\/icons\/dynamic/.test(iconsEntry))
    failures.push('AC-8.IC11: the ./icons entry module must not import the autoload module.');
} catch {
  failures.push('AC-8.IC11: the emitted autoload module (js and declarations) is missing.');
}
if (typeof manifest.dependencies?.['@lucide/icons'] !== 'string') {
  failures.push('The runtime dependency @lucide/icons must be declared in package.json.');
}
if (manifest.devDependencies?.['@tabler/icons'])
  failures.push('The legacy @tabler/icons dependency must be removed.');

for (const target of [
  'dist/icons/index.js',
  'dist/icons/index.d.ts',
  'dist/icons/package.json',
  'dist/icons/foundations/icons/index.js',
  'dist/icons/foundations/icons/index.d.ts',
  'dist/icons/foundations/icons/icon-registry.js',
  'dist/icons/integrations/basics/index.js',
  'dist/icons/integrations/basics/index.d.ts',
  'dist/icons/integrations/basics/is-plain-object.js',
  'dist/icons/integrations/basics/is-plain-object.d.ts',
]) {
  try {
    await access(resolve(root, target));
  } catch {
    failures.push(`Required icon package output is missing: ${target}`);
  }
}

const generatedNamesPath = resolve(root, 'src/foundations/icons/icon.constants.generated.ts');
try {
  const generatedNames = await readFile(generatedNamesPath, 'utf8');
  if (!generatedNames.includes('export const ICONS'))
    failures.push('Generated Lucide constants must export ICONS.');
  if (!/(?:\"home\"|home)\s*:\s*(?:\"house\"|'house')/.test(generatedNames))
    failures.push('Generated Lucide constants must preserve ICONS.outline.home.');
  if (!/(?:\"close\"|close)\s*:\s*(?:\"x\"|'x')/.test(generatedNames))
    failures.push('Generated Lucide constants must preserve ICONS.outline.close.');
  if (!/(?:\"warning\"|warning)\s*:\s*(?:\"triangle-alert\"|'triangle-alert')/.test(generatedNames))
    failures.push('Generated Lucide constants must preserve ICONS.outline.warning.');
} catch {
  failures.push('Generated Lucide icon constants are missing.');
}

try {
  const component = await readFile(
    resolve(root, 'src/components/primitives/au-icon/au-icon.tsx'),
    'utf8',
  );
  if (!component.includes("import('./icon-loader')"))
    failures.push(
      'au-icon must lazy-load its Lucide adapter so the dynamic map is absent from the initial component chunk.',
    );
  if (!component.includes('@Prop({ reflect: true }) icon?: IconName;'))
    failures.push('au-icon must expose the preferred icon property.');
  if (!component.includes('@Prop({ reflect: true }) name?: IconName;'))
    failures.push('au-icon must retain the deprecated name compatibility property.');
  if (!component.includes('@Prop({ reflect: true }) color?: string;'))
    failures.push('au-icon must expose the color property.');
} catch {
  failures.push('The au-icon component source is missing.');
}

try {
  const story = await readFile(
    resolve(root, 'src/components/primitives/au-icon/stories/au-icon.stories.ts'),
    'utf8',
  );
  if (story.includes('ICONS.filled') || story.includes('Tabler'))
    failures.push('The icon stories must use the Lucide catalogue only.');
  if (story.includes('foundations/icons/lucide/'))
    failures.push('The icon catalogue story must not import per-icon source modules.');
} catch {
  failures.push('The au-icon Storybook story is missing.');
}

for (const legacyPath of [
  'src/foundations/icons/tabler-outline',
  'src/foundations/icons/tabler-filled',
  'src/foundations/icons/lucide',
  'src/components/primitives/au-icon/built-in-icon-loader.generated.ts',
  'dist/icons/tabler-outline',
  'dist/icons/tabler-filled',
  'dist/icons/lucide',
]) {
  try {
    const details = await stat(resolve(root, legacyPath));
    if (details.isDirectory() || details.isFile())
      failures.push(
        `Legacy generated icon source/output remains: ${legacyPath}. Run npm run icons:legacy:clean.`,
      );
  } catch {
    // A missing legacy path is the desired state.
  }
}

if (failures.length) {
  console.error('Aurora icon package validation failed:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else {
  console.log(
    'Aurora icon package verified (Lucide names-only constants, one public entrypoint, lazy dynamic loading).',
  );
}
