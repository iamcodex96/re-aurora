const seen = new WeakMap<Document, Set<string>>();

/**
 * Log `message` with `console.warn` at most once per document and `key`, so a page with many
 * instances of one tag gets one warning, not one per instance. Returns whether it logged.
 */
export function warnOncePerDocument(doc: Document, key: string, message: string): boolean {
  let keys = seen.get(doc);
  if (!keys) {
    keys = new Set();
    seen.set(doc, keys);
  }
  if (keys.has(key)) return false;
  keys.add(key);
  console.warn(message);
  return true;
}
