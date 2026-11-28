// Pure helpers for scripts/check-custom-elements.mjs (spec phase5-step8-foundations, section 6).
// Nothing here reads a file, so the logic can be unit tested with fixtures.

/** @typedef {{ tag: string, kind: 'attribute' | 'event', name: string }} UndocumentedName */

/**
 * The custom-element declarations of a Custom Elements Manifest.
 * @param {import('./custom-elements-check.mjs').CustomElementsManifest} manifest
 */
export function customElementDeclarations(manifest) {
  return (manifest?.modules ?? [])
    .flatMap((module) => module.declarations ?? [])
    .filter((declaration) => declaration.customElement === true && declaration.tagName);
}

/** The sorted tag names declared by a manifest. */
export function declaredTags(manifest) {
  return customElementDeclarations(manifest)
    .map((declaration) => declaration.tagName)
    .sort();
}

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// A name counts as documented when it occurs as a whole token: not glued to a longer identifier
// (`fontsize` does not document `size`, `x-changed` does not document `x-change`).
const mentions = (readme, name) =>
  new RegExp(`(?<![A-Za-z0-9_-])${escapeRegExp(name)}(?![A-Za-z0-9_-])`).test(readme);

/**
 * Every attribute and event name of the manifest that its component's README does not mention.
 * @param {import('./custom-elements-check.mjs').CustomElementsManifest} manifest
 * @param {Record<string, string>} readmes README text by tag name
 * @returns {UndocumentedName[]}
 */
export function findUndocumented(manifest, readmes) {
  const missing = [];
  for (const declaration of customElementDeclarations(manifest)) {
    const tag = declaration.tagName;
    const readme = readmes[tag] ?? '';
    const names = [
      ...(declaration.attributes ?? []).map((attribute) => ['attribute', attribute.name]),
      ...(declaration.events ?? []).map((event) => ['event', event.name]),
    ];
    for (const [kind, name] of names) {
      if (!mentions(readme, name)) missing.push({ tag, kind, name });
    }
  }
  return missing;
}
