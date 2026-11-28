// Builds a minimal Vite consumer against the built package (run after `build:lib`). AC-8.FX7: an
// application without Flux can bundle every component subpath and the public shared modules.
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

if (failures.length > 0) {
  console.error(`Consumer build check failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    'AC-8.FX7 verified: a consumer without Flux or rxjs bundles every component and shared module.',
  );
}
