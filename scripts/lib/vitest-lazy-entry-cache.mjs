import { createHash } from 'node:crypto';
import { readdirSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * Vitest's file-system module cache is keyed by the content of a module. Stencil's lazy loader
 * (`dist/aurora/p-*.js`) is transformed into a map of the `./*.entry.js` files that existed at
 * transform time, so a rebuild that only adds entries (a new component) leaves the loader unchanged
 * and the stale map is reused: `Unknown variable dynamic import: ./p-<hash>.entry.js` and timeouts.
 * Adding the entry listing to the key of such a module invalidates it exactly when the listing
 * changes, and keeps the cache for every other module.
 */
const ENTRY_IMPORT = /import\s*\(\s*`[^`]*\$\{[^`]*\}\.entry\.js/;
const ENTRY_FILE = /\.entry\.js$/;

const listEntries = (directory) => readdirSync(directory).filter((name) => ENTRY_FILE.test(name));

/**
 * @param {{ id: string, sourceCode: string }} module
 * @param {(directory: string) => string[]} [list]
 * @returns {string | undefined}
 */
export function lazyEntryCacheKey({ id, sourceCode }, list = listEntries) {
  if (!ENTRY_IMPORT.test(sourceCode)) return undefined;
  let entries;
  try {
    entries = list(dirname(id));
  } catch {
    return undefined;
  }
  const digest = createHash('sha1')
    .update([...entries].sort().join('\n'))
    .digest('hex');
  return `lazy-entries:${digest}`;
}

/** A Vitest plugin that registers {@link lazyEntryCacheKey} for the project it is added to. */
export function lazyEntryCachePlugin() {
  return {
    name: 'aurora-lazy-entry-cache',
    configureVitest({ defineCacheKeyGenerator }) {
      defineCacheKeyGenerator((module) => lazyEntryCacheKey(module));
    },
  };
}
