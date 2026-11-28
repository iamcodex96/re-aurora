import { access, readdir, readFile, writeFile } from 'node:fs/promises';
import { relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const packagePath = resolve(root, 'package.json');
const manifest = JSON.parse(await readFile(packagePath, 'utf8'));

async function findByBasename(directory, basename) {
  const matches = [];
  async function visit(current) {
    let entries;
    try {
      entries = await readdir(current, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = resolve(current, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile() && entry.name === basename) matches.push(path);
    }
  }
  await visit(directory);
  return matches;
}

const componentEntries = Object.entries(manifest.exports ?? {}).filter(
  ([subpath, value]) =>
    /^\.\/(actions|forms|layout|navigation|data-display|feedback|overlays|primitives)\/[a-z0-9-]+$/.test(
      subpath,
    ) &&
    value &&
    typeof value === 'object',
);
if (componentEntries.length === 0)
  throw new Error('No component subpath exports were found in package.json.');

const errors = [];
for (const [subpath, value] of componentEntries) {
  const tag = subpath.split('/').at(-1);
  const jsMatches = await findByBasename(resolve(root, 'dist/components'), `${tag}.js`);
  const typeMatches = await findByBasename(resolve(root, 'dist/types/components'), `${tag}.d.ts`);
  if (jsMatches.length !== 1) {
    errors.push(
      `${subpath}: expected exactly one dist/components/**/${tag}.js, found ${jsMatches.length}`,
    );
    continue;
  }
  if (typeMatches.length !== 1) {
    errors.push(
      `${subpath}: expected exactly one dist/types/components/**/${tag}.d.ts, found ${typeMatches.length}`,
    );
    continue;
  }
  value.import = `./${relative(root, jsMatches[0]).split(sep).join('/')}`;
  value.types = `./${relative(root, typeMatches[0]).split(sep).join('/')}`;
}
const publicConstantEntries = [
  ['actions/au-button/constants', 'au-button.constants'],
  ['feedback/au-alert/constants', 'au-alert.constants'],
  ['feedback/au-progress/constants', 'au-progress.constants'],
  ['feedback/au-skeleton/constants', 'au-skeleton.constants'],
  ['feedback/au-toast/constants', 'au-toast.constants'],
  ['data-display/au-accordion/constants', 'au-accordion.constants'],
  ['data-display/au-avatar/constants', 'au-avatar.constants'],
  ['data-display/au-badge/constants', 'au-badge.constants'],
  ['data-display/au-card/constants', 'au-card.constants'],
  ['data-display/au-chip/constants', 'au-chip.constants'],
  ['data-display/au-code-block/constants', 'au-code-block.constants'],
  ['data-display/au-kbd/constants', 'au-kbd.constants'],
  ['data-display/au-list/constants', 'au-list.constants'],
  ['data-display/au-stat/constants', 'au-stat.constants'],
  ['data-display/au-table/constants', 'au-table.constants'],
  ['forms/au-combobox/constants', 'au-combobox.constants'],
  ['forms/au-segmented-control/constants', 'au-segmented-control.constants'],
  ['forms/au-slider/constants', 'au-slider.constants'],
  ['forms/au-number-input/constants', 'au-number-input.constants'],
  ['layout/au-container/constants', 'au-container.constants'],
  ['layout/au-divider/constants', 'au-divider.constants'],
  ['layout/au-splitter/constants', 'au-splitter.constants'],
  ['overlays/au-dialog/constants', 'au-dialog.constants'],
  ['overlays/au-menu/constants', 'au-menu.constants'],
  ['overlays/au-popover/constants', 'au-popover.constants'],
  ['overlays/au-tooltip/constants', 'au-tooltip.constants'],
];
// Public service modules (spec D.10 task 6): plain modules that carry no decorated component, such
// as the `showToast()` service. They are resolved from dist/collection exactly like the constants.
const publicServiceEntries = [['feedback/au-toast/service', 'au-toast.service']];
for (const [subpath, basename] of [...publicConstantEntries, ...publicServiceEntries]) {
  const value = manifest.exports?.[`./${subpath}`];
  if (!value || typeof value !== 'object') {
    errors.push(`./${subpath}: package.json public module export is missing.`);
    continue;
  }
  const jsMatches = await findByBasename(resolve(root, 'dist/collection'), `${basename}.js`);
  const typeMatches = await findByBasename(
    resolve(root, 'dist/types/components'),
    `${basename}.d.ts`,
  );
  if (jsMatches.length !== 1) {
    errors.push(
      `./${subpath}: expected exactly one dist/collection/**/${basename}.js, found ${jsMatches.length}`,
    );
    continue;
  }
  if (typeMatches.length !== 1) {
    errors.push(
      `./${subpath}: expected exactly one dist/types/components/**/${basename}.d.ts, found ${typeMatches.length}`,
    );
    continue;
  }
  value.import = `./${relative(root, jsMatches[0]).split(sep).join('/')}`;
  value.types = `./${relative(root, typeMatches[0]).split(sep).join('/')}`;
}

// Public shared modules (spec phase5-step6-foundations, F1; phase5-step7, TH-D1): plain modules under
// `src/shared/` or `src/foundations/` with a package export, such as the clipboard service and the
// theme service. They are resolved from dist/collection and dist/types by exact path, because their
// basename is not unique across the package.
const publicSharedEntries = [
  ['clipboard', 'shared/clipboard/clipboard'],
  ['observers', 'shared/observers/index'],
  ['announcer', 'shared/live-announcer/public'],
  ['flux', 'integrations/flux/provide'],
  ['theme', 'foundations/themes/theme'],
];
const exists = (path) =>
  access(path).then(
    () => true,
    () => false,
  );
for (const [subpath, modulePath] of publicSharedEntries) {
  const value = manifest.exports?.[`./${subpath}`];
  if (!value || typeof value !== 'object') {
    errors.push(`./${subpath}: package.json public module export is missing.`);
    continue;
  }
  const js = resolve(root, 'dist/collection', `${modulePath}.js`);
  const types = resolve(root, 'dist/types', `${modulePath}.d.ts`);
  if (!(await exists(js)) || !(await exists(types))) {
    errors.push(
      `./${subpath}: expected dist/collection/${modulePath}.js and dist/types/${modulePath}.d.ts.`,
    );
    continue;
  }
  value.import = `./${relative(root, js).split(sep).join('/')}`;
  value.types = `./${relative(root, types).split(sep).join('/')}`;
}

if (errors.length) {
  console.error(
    'Could not generate component exports from Stencil outputs:\n- ' + errors.join('\n- '),
  );
  process.exitCode = 1;
} else {
  await writeFile(packagePath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(
    `Generated ${componentEntries.length} component exports, ${publicConstantEntries.length} sidecar constants exports and ${publicServiceEntries.length} service exports and ${publicSharedEntries.length} shared module exports from actual Stencil outputs.`,
  );
}
