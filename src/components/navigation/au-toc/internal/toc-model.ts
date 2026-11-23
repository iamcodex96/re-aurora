/**
 * Pure model of `au-toc` (spec TC3, TC6): the active-heading rule, the activation line and the
 * tree of entries. It has no DOM and no observer, so every rule is unit-tested.
 */

export interface TocEntry {
  id: string;
  level: number;
  label: string;
}

export interface TocNode extends TocEntry {
  children: TocNode[];
}

/** `10px` or `-50%`: the only lengths an `IntersectionObserver` root margin accepts. */
const MARGIN_VALUE = /^(-?\d*\.?\d+)(px|%)$/;

/**
 * Activation line in viewport px: root top + root height + the bottom margin (px, or % of the
 * root height). The margin is read as a CSS margin shorthand of one to four values. Null when it
 * is invalid.
 */
export function activationLine(
  rootMargin: string,
  rootTop: number,
  rootHeight: number,
): number | null {
  const values = rootMargin.trim().split(/\s+/);
  if (values.length < 1 || values.length > 4) return null;
  // top right bottom left: one value is every side, two are (top and bottom) (left and right).
  const bottom = values[values.length < 3 ? 0 : 2] as string;
  for (const value of values) {
    if (!MARGIN_VALUE.test(value)) return null;
  }
  const match = MARGIN_VALUE.exec(bottom) as RegExpExecArray;
  const amount = Number.parseFloat(match[1] as string);
  const px = match[2] === '%' ? (amount / 100) * rootHeight : amount;
  return rootTop + rootHeight + px;
}

/**
 * Rules (1) to (3) of TC6. `tops` are the heading tops in document order. Returns -1 for none.
 *
 * 1. At the end of a scrollable document: the last heading whose top is above the viewport bottom
 *    (a short last section never reaches the line). If none qualifies, rule 2 applies.
 * 2. Otherwise the last heading whose top is at or above the activation line.
 * 3. Otherwise none.
 */
export function activeHeadingIndex(input: {
  tops: number[];
  line: number;
  atEnd: boolean;
  viewportBottom: number;
}): number {
  const { tops, line, atEnd, viewportBottom } = input;
  if (atEnd) {
    const entered = lastIndexWhere(tops, (top) => top < viewportBottom);
    if (entered !== -1) return entered;
  }
  return lastIndexWhere(tops, (top) => top <= line);
}

function lastIndexWhere(values: number[], test: (value: number) => boolean): number {
  for (let index = values.length - 1; index >= 0; index -= 1) {
    if (test(values[index] as number)) return index;
  }
  return -1;
}

/**
 * Nests every entry under the closest preceding entry with a lower level. Entries at or below the
 * first level are top-level (so `h2` then `h4` nests the `h4` under the `h2`).
 */
export function buildTocTree(entries: TocEntry[]): TocNode[] {
  const roots: TocNode[] = [];
  const stack: TocNode[] = [];
  for (const entry of entries) {
    const node: TocNode = { ...entry, children: [] };
    while (stack.length > 0 && (stack[stack.length - 1] as TocNode).level >= node.level) {
      stack.pop();
    }
    const parent = stack[stack.length - 1];
    if (parent) parent.children.push(node);
    else roots.push(node);
    stack.push(node);
  }
  return roots;
}

/** `aria-level` for `role="heading"`, else the `hN` tag number, else 2. */
export function headingLevel(
  tagName: string,
  role: string | null,
  ariaLevel: string | null,
): number {
  if (role?.trim().toLowerCase() === 'heading' && ariaLevel !== null) {
    const level = Number.parseInt(ariaLevel, 10);
    if (Number.isInteger(level) && level >= 1 && /^\s*\d+\s*$/.test(ariaLevel)) return level;
  }
  const tag = /^H([1-6])$/i.exec(tagName);
  return tag ? Number(tag[1]) : 2;
}

/** The trimmed override, else the text with whitespace collapsed. Null when both are blank. */
export function tocLabel(textContent: string | null, override: string | null): string | null {
  const custom = override?.trim();
  if (custom) return custom;
  const text = (textContent ?? '').replace(/\s+/g, ' ').trim();
  return text === '' ? null : text;
}
