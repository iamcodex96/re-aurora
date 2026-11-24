const LANGUAGE_CLASS = /^lang(?:uage)?-(.+)$/;

const childElement = (parent: Element, tag: string): Element | undefined =>
  Array.from(parent.children).find((child) => child.localName === tag);

/** The first class token that names a language (`language-ts`, `lang-py`), without its prefix. */
function languageOf(element: Element | null | undefined): string {
  if (!element) return '';
  for (const token of Array.from(element.classList)) {
    const match = LANGUAGE_CLASS.exec(token);
    if (match?.[1]) return match[1];
  }
  return '';
}

/**
 * Reads the light-DOM source of a block (spec D2): the first `pre` element child's text, else the
 * first `code` element child's, else the host's own text. The language is the first class that
 * matches `language-*` or `lang-*` on the source `code`, then on the source `pre`. The text is not
 * normalized here.
 */
export function readLightSource(host: Element): { text: string; language: string } {
  const pre = childElement(host, 'pre');
  if (pre) {
    const code = pre.querySelector('code');
    return { text: pre.textContent ?? '', language: languageOf(code) || languageOf(pre) };
  }
  const code = childElement(host, 'code');
  if (code) return { text: code.textContent ?? '', language: languageOf(code) };
  return { text: host.textContent ?? '', language: '' };
}
