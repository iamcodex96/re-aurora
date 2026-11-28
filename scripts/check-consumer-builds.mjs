// Builds minimal Vite consumers against the built package (run after `build:lib`). AC-8.FX7: an
// application without Flux can bundle every component subpath and the public shared modules.
// AC-8.IC1 and AC-8.IC2: a consumer pays only for the icons it registers or imports, with no names
// object and no import map unless it opts in.
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildConsumer, formatBytes } from './lib/consumer-build.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
const failures = [];

const componentSubpaths = Object.entries(manifest.exports ?? {})
  .filter(
    ([, value]) =>
      typeof value?.import === 'string' && value.import.startsWith('./dist/components/'),
  )
  .map(([subpath]) => subpath);
const sharedSubpaths = ['./flux', './observers', './announcer', './clipboard'];
const FLUX_FREE = [/^@re-code\/flux(\/|$)/, /^rxjs(\/|$)/];
const specifierPattern =
  /(?:\bfrom\s*|\bimport\s*\(?\s*)(["'`])(@re-code\/flux|rxjs)(?:\/[^"'`]*)?\1/;

if (componentSubpaths.length === 0) failures.push('No component subpath export was found.');

// A control first: the resolver plugin must really reject Flux, or the main check proves nothing.
try {
  await buildConsumer({
    root,
    imports: ['@re-code/flux/core'],
    rejectSpecifiers: FLUX_FREE,
  });
  failures.push('AC-8.FX7: the resolver plugin did not reject @re-code/flux/core (control build).');
} catch (error) {
  if (!/rejected by the consumer build/.test(String(error?.message ?? error)))
    failures.push(
      `AC-8.FX7: the control build failed for another reason: ${error?.message ?? error}`,
    );
}

const subpaths = [...componentSubpaths, ...sharedSubpaths];
let result;
try {
  result = await buildConsumer({
    root,
    imports: subpaths.map((subpath) => `@re-code/aurora/${subpath.slice(2)}`),
    rejectSpecifiers: FLUX_FREE,
  });
} catch (error) {
  failures.push(`AC-8.FX7: the consumer build failed: ${error?.message ?? error}`);
}

if (result) {
  const offenders = result.files.filter(
    (file) => typeof file.source === 'string' && specifierPattern.test(file.source),
  );
  if (offenders.length > 0)
    failures.push(
      `AC-8.FX7: emitted files import Flux or rxjs: ${offenders.map((file) => file.name).join(', ')}.`,
    );
  // The duplicate warning has to name `@re-code/flux` (AC-8.FX4), so that text may ship in a Flux-free
  // bundle. It must be the only place: a file that mentions Flux without the warning is a leak.
  const mentions = result.files.filter(
    (file) => typeof file.source === 'string' && file.source.includes('@re-code/flux'),
  );
  const strays = mentions.filter((file) => !file.source.includes('aurora-flux:duplicate'));
  if (strays.length > 0)
    failures.push(
      `AC-8.FX7: emitted files name @re-code/flux outside the duplicate warning: ${strays.map((file) => file.name).join(', ')}.`,
    );
  const js = result.files.filter((file) => file.name.endsWith('.js'));
  console.log(
    `Consumer build (${subpaths.length} subpaths, no Flux, no rxjs): ${result.files.length} files, ` +
      `${js.length} JS, ${formatBytes(result.totalBytes)} raw, ${formatBytes(result.totalGzip)} gzip.`,
  );
}

// ---- AC-8.IC1, AC-8.IC2: the cost of au-icon ------------------------------------------------------
// `zodiac-virgo` and `a-arrow-down` are quoted keys that occur in the ICONS names object and in Lucide's
// dynamic import map, and nowhere in the data of a single icon.
const ICON_SENTINELS = ['zodiac-virgo', 'a-arrow-down'];
// The budgets of AC-8.IC1 (spec section 8.2), measured in task 21 and recorded in docs/ICONS.md.
const IC1_MAX_JS_FILES = 20;
const IC1_MAX_ENTRY_GZIP = 20_000;
const sentinelFiles = (files) =>
  files.filter(
    (file) =>
      typeof file.source === 'string' &&
      ICON_SENTINELS.some((sentinel) => file.source.includes(sentinel)),
  );
/** The entry chunk plus everything it imports statically. */
function entryWithStaticImports(files) {
  const chunks = new Map(
    files.filter((file) => file.type === 'chunk').map((file) => [file.name, file]),
  );
  const seen = new Set();
  const visit = (name) => {
    const chunk = chunks.get(name);
    if (!chunk || seen.has(name)) return;
    seen.add(name);
    chunk.imports.forEach(visit);
  };
  for (const chunk of chunks.values()) if (chunk.isEntry) visit(chunk.name);
  const included = [...seen].map((name) => chunks.get(name));
  return {
    files: included.length,
    bytes: included.reduce((sum, file) => sum + file.bytes, 0),
    gzip: included.reduce((sum, file) => sum + file.gzip, 0),
  };
}
/**
 * The Lucide icon slugs that are emitted as their own chunk. Stencil already bundles each per-icon
 * module into a `dist/components/p-*.js` chunk, so the consumer's build sees its data, not the Lucide
 * module path: an icon chunk is a non-entry chunk that is nothing but `{ name: '<slug>', ..., node: [[` .
 */
function emittedIconSlugs(files) {
  const slugs = new Set();
  for (const file of files) {
    if (file.type !== 'chunk' || file.isEntry || typeof file.source !== 'string') continue;
    // The minifier writes strings with a double quote, a single quote or a backtick.
    const match =
      /^[\s\S]{0,400}?\{name:["'`]([a-z0-9-]+)["'`],(?:size|width):\d+,[\s\S]*?node:\[\[/.exec(
        file.source,
      );
    if (match && file.bytes < 4000) slugs.add(match[1]);
  }
  return [...slugs].sort();
}

// The M12 set: ten icons imported by name from the typed root entry of @lucide/icons.
const IC1_ENTRY = `
import { defineCustomElement } from '@re-code/aurora/primitives/au-icon';
import { registerLucideIcons } from '@re-code/aurora/icons';
import { Play, Pause, Check, Square, Copy, RotateCcw, RefreshCw, RotateCcwClock, Braces, ArrowRight } from '@lucide/icons';
registerLucideIcons(Play, Pause, Check, Square, Copy, RotateCcw, RefreshCw, RotateCcwClock, Braces, ArrowRight);
defineCustomElement();
`;

// Controls first: the sentinels and the budgets must really trip, or the main checks prove nothing.
try {
  const names = await buildConsumer({
    root,
    entry: `import { ICONS } from '@re-code/aurora/icons';\nglobalThis.__icons = ICONS;`,
  });
  if (sentinelFiles(names.files).length === 0)
    failures.push('AC-8.IC1: the control build that uses ICONS did not emit a sentinel.');
  const autoload = await buildConsumer({
    root,
    entry: `import { enableIconAutoload } from '@re-code/aurora/icons/autoload';\nenableIconAutoload();`,
  });
  if (sentinelFiles(autoload.files).length === 0)
    failures.push('AC-8.IC1: the control build that opts in to autoload did not emit a sentinel.');
  if (!emittedIconSlugs(autoload.files).includes('play'))
    failures.push(
      'AC-8.IC2: the icon chunk detector did not find a non-core icon (play) in the autoload control.',
    );
  if (autoload.files.filter((file) => file.name.endsWith('.js')).length <= IC1_MAX_JS_FILES)
    failures.push(
      'AC-8.IC1: the control build that opts in to autoload stayed within the file budget.',
    );
} catch (error) {
  failures.push(`AC-8.IC1: a control build failed: ${error?.message ?? error}`);
}

try {
  const result = await buildConsumer({ root, entry: IC1_ENTRY });
  const js = result.files.filter((file) => file.name.endsWith('.js'));
  const entry = entryWithStaticImports(result.files);
  const offenders = sentinelFiles(result.files);
  if (offenders.length > 0)
    failures.push(
      `AC-8.IC1: emitted files contain the names object or the import map (${ICON_SENTINELS.join(', ')}): ${offenders.map((file) => file.name).join(', ')}.`,
    );
  if (js.length > IC1_MAX_JS_FILES)
    failures.push(
      `AC-8.IC1: ${js.length} JS files were emitted, the budget is ${IC1_MAX_JS_FILES}.`,
    );
  if (entry.gzip > IC1_MAX_ENTRY_GZIP)
    failures.push(
      `AC-8.IC1: the entry chunk plus its static imports is ${formatBytes(entry.gzip)} gzip, the budget is ${formatBytes(IC1_MAX_ENTRY_GZIP)}.`,
    );
  console.log(
    `Icon consumer (au-icon plus ten registered icons): ${js.length} JS files (budget ${IC1_MAX_JS_FILES}), ` +
      `entry plus static imports ${entry.files} file, ${formatBytes(entry.bytes)} raw, ${formatBytes(entry.gzip)} gzip ` +
      `(budget ${formatBytes(IC1_MAX_ENTRY_GZIP)}), ${formatBytes(result.totalGzip)} gzip in all.`,
  );
} catch (error) {
  failures.push(`AC-8.IC1: the icon consumer build failed: ${error?.message ?? error}`);
}

// AC-8.IC2: a consumer of au-alert alone. Its icons are among the core icon chunks.
try {
  const coreSource = await readFile(
    resolve(root, 'src/components/primitives/au-icon/core-icons.ts'),
    'utf8',
  );
  const coreSlugs = [...coreSource.matchAll(/import\('@lucide\/icons\/icons\/([a-z0-9-]+)'\)/g)]
    .map((match) => match[1])
    .sort();
  const ALERT_ICONS = ['circle-check', 'info', 'octagon-alert', 'triangle-alert', 'x'];
  const result = await buildConsumer({ root, imports: ['@re-code/aurora/feedback/au-alert'] });
  const offenders = sentinelFiles(result.files);
  if (offenders.length > 0)
    failures.push(
      `AC-8.IC2: the au-alert consumer emitted the names object or the import map: ${offenders.map((file) => file.name).join(', ')}.`,
    );
  const emitted = emittedIconSlugs(result.files);
  const missing = ALERT_ICONS.filter((slug) => !emitted.includes(slug));
  const outsideCore = emitted.filter((slug) => !coreSlugs.includes(slug));
  if (coreSlugs.length === 0) failures.push('AC-8.IC2: no core icon importer was found.');
  if (missing.length > 0)
    failures.push(`AC-8.IC2: the alert's icons are not their own chunks: ${missing.join(', ')}.`);
  if (outsideCore.length > 0)
    failures.push(`AC-8.IC2: icon chunks outside the core icons: ${outsideCore.join(', ')}.`);
  const js = result.files.filter((file) => file.name.endsWith('.js'));
  console.log(
    `Icon consumer (au-alert alone): ${js.length} JS files, ${emitted.length} icon chunks (${emitted.join(', ')}), ` +
      `${formatBytes(result.totalGzip)} gzip in all.`,
  );
} catch (error) {
  failures.push(`AC-8.IC2: the au-alert consumer build failed: ${error?.message ?? error}`);
}

if (failures.length > 0) {
  console.error(`Consumer build check failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    'AC-8.FX7 verified: a consumer without Flux or rxjs bundles every component and shared module.',
  );
  console.log(
    'AC-8.IC1, AC-8.IC2 verified: a consumer pays only for the icons it registers, and au-alert emits only core icon chunks.',
  );
}
