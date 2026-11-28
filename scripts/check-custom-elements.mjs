// Checks the Custom Elements Manifest against the public component metadata (run by `check:package`,
// after `build:lib`). Spec: docs/specs/phase5-step8-foundations.md, section 6 (CE-D5).
//   AC-8.CE1  the manifest has one custom-element declaration per component subpath export, and its
//             tag set equals the HTMLElementTagNameMap keys of dist/types/components.d.ts;
//   AC-8.CE2  the decorator metadata is carried (spot checks);
//   CE-D5 (b) every attribute and event name of the manifest appears in the README of its component;
//   AC-8.CE5  package.json points at the manifest and exports it and the Vue types, and dist/types/vue.d.ts
//             declares exactly the manifest's tag set, each over an existing LocalJSX interface.
import { access, readFile, readdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  customElementDeclarations,
  declaredTags,
  findUndocumented,
} from './lib/custom-elements-check.mjs';
import { declaredVueTags, renderVueTypes, tagToInterfaceName } from './lib/vue-types.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const read = (path) => readFile(resolve(root, path), 'utf8');
const failures = [];
const fail = (id, message) => failures.push(`${id}: ${message}`);
const sameSet = (left, right) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

const packageJson = JSON.parse(await read('package.json'));
const componentTags = Object.keys(packageJson.exports ?? {})
  .filter((subpath) =>
    /^\.\/(actions|forms|layout|navigation|data-display|feedback|overlays|primitives)\/au-[a-z0-9-]+$/.test(
      subpath,
    ),
  )
  .map((subpath) => subpath.split('/').at(-1))
  .sort();

// The manifest the package points at (AC-8.CE5, task 16 part).
const manifestPath = packageJson.customElements;
if (typeof manifestPath !== 'string' || !manifestPath.startsWith('./')) {
  fail('AC-8.CE5', 'package.json "customElements" must point to the manifest file.');
}
if (packageJson.exports?.['./custom-elements.json'] !== manifestPath) {
  fail('AC-8.CE5', 'package.json must export ./custom-elements.json as the "customElements" file.');
}

const vueTypes = packageJson.exports?.['./vue']?.types;
if (vueTypes !== './dist/types/vue.d.ts')
  fail('AC-8.CE5', 'package.json must export ./vue with the types file ./dist/types/vue.d.ts.');

let manifest;
try {
  manifest = JSON.parse(await read(manifestPath ?? 'dist/custom-elements.json'));
} catch (error) {
  fail('AC-8.CE1', `the manifest could not be read (${manifestPath}): ${error?.message ?? error}`);
}

if (manifest) {
  if (typeof manifest.schemaVersion !== 'string' || manifest.schemaVersion === '')
    fail('AC-8.CE1', 'the manifest has no string "schemaVersion".');

  const tags = declaredTags(manifest);
  const declarations = customElementDeclarations(manifest);
  if (new Set(tags).size !== tags.length || declarations.length !== tags.length)
    fail('AC-8.CE1', 'a tag is declared more than once in the manifest.');
  if (!sameSet(tags, componentTags)) {
    const missing = componentTags.filter((tag) => !tags.includes(tag));
    const extra = tags.filter((tag) => !componentTags.includes(tag));
    fail(
      'AC-8.CE1',
      `the manifest tag set differs from the component subpath exports (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}).`,
    );
  }

  const typings = await read('dist/types/components.d.ts');
  const mapSource = typings.match(/interface HTMLElementTagNameMap\s*\{([^}]*)\}/)?.[1] ?? '';
  const mapTags = [...mapSource.matchAll(/"(au-[a-z0-9-]+)"\s*:/g)].map((match) => match[1]).sort();
  if (!sameSet(tags, mapTags)) {
    const missing = mapTags.filter((tag) => !tags.includes(tag));
    const extra = tags.filter((tag) => !mapTags.includes(tag));
    fail(
      'AC-8.CE1',
      `the manifest tag set differs from the HTMLElementTagNameMap keys (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}).`,
    );
  }

  // AC-8.CE5: the Vue types declare exactly the manifest's tag set, and are the generator's output.
  let vueSource = '';
  try {
    vueSource = await read(vueTypes ?? 'dist/types/vue.d.ts');
  } catch (error) {
    fail('AC-8.CE5', `the Vue types could not be read (${vueTypes}): ${error?.message ?? error}`);
  }
  if (vueSource) {
    const vueTags = declaredVueTags(vueSource);
    if (!sameSet(tags, vueTags)) {
      const missing = tags.filter((tag) => !vueTags.includes(tag));
      const extra = vueTags.filter((tag) => !tags.includes(tag));
      fail(
        'AC-8.CE5',
        `vue.d.ts declares a different tag set than the manifest (missing: ${missing.join(', ') || 'none'}; extra: ${extra.join(', ') || 'none'}).`,
      );
    }
    const expected = renderVueTypes(tags, {
      componentsModule: './components',
      source: 'dist/custom-elements.json',
    });
    if (vueSource !== expected)
      fail(
        'AC-8.CE5',
        'vue.d.ts differs from the output of scripts/generate-vue-types.mjs (do not edit it by hand).',
      );
    const localJsx = typings.slice(typings.indexOf('declare namespace LocalJSX'));
    for (const tag of tags) {
      const name = tagToInterfaceName(tag);
      if (!new RegExp(`^\\s+interface ${name}\\s*\\{`, 'm').test(localJsx))
        fail('AC-8.CE5', `vue.d.ts maps ${tag} to LocalJSX.${name}, which components.d.ts lacks.`);
    }
  }

  // AC-8.CE2: decorator metadata reaches the manifest.
  const byTag = new Map(declarations.map((declaration) => [declaration.tagName, declaration]));
  const tabs = byTag.get('au-tabs');
  if (!tabs?.events?.some((event) => event.name === 'au-tab-change'))
    fail('AC-8.CE2', 'au-tabs has no "au-tab-change" event in the manifest.');
  const toc = byTag.get('au-toc');
  if (!toc?.members?.some((member) => member.kind === 'method' && member.name === 'refresh'))
    fail('AC-8.CE2', 'au-toc has no "refresh" method in the manifest.');
  const variant = byTag
    .get('au-button')
    ?.attributes?.find((attribute) => attribute.name === 'variant');
  if (!variant) fail('AC-8.CE2', 'au-button has no "variant" attribute in the manifest.');
  else if (variant.default === undefined || variant.default === '')
    fail('AC-8.CE2', 'the "variant" attribute of au-button has no default in the manifest.');

  // CE-D5 (b): the READMEs name every attribute and event.
  const readmes = {};
  for (const domain of await readdir(resolve(root, 'src/components'), { withFileTypes: true })) {
    if (!domain.isDirectory()) continue;
    for (const tag of tags) {
      const path = `src/components/${domain.name}/${tag}/README.md`;
      try {
        await access(resolve(root, path));
        readmes[tag] = await read(path);
      } catch {
        // not in this domain
      }
    }
  }
  for (const { tag, kind, name } of findUndocumented(manifest, readmes))
    fail(
      'CE-D5',
      `the README of ${tag} does not mention the ${kind} "${name}" (docs drift: document it in the README).`,
    );

  if (failures.length === 0)
    console.log(
      `Custom Elements Manifest check: ${tags.length} tags, ${declarations.reduce(
        (sum, declaration) => sum + (declaration.attributes?.length ?? 0),
        0,
      )} attributes and ${declarations.reduce(
        (sum, declaration) => sum + (declaration.events?.length ?? 0),
        0,
      )} events, all documented.`,
    );
}

if (failures.length > 0) {
  console.error(`Custom Elements Manifest check failed:\n- ${failures.join('\n- ')}`);
  process.exitCode = 1;
} else {
  console.log(
    'AC-8.CE1, AC-8.CE2, AC-8.CE5 verified: the manifest and the Vue types match the exports and the public types.',
  );
}
