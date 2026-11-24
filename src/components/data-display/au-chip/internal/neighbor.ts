const CHIP_TAG = 'au-chip';

type ChipLike = HTMLElement & { removed?: boolean; disabled?: boolean };

/** The `au-chip` children of an element. */
const chipChildren = (parent: Element): ChipLike[] =>
  Array.from(parent.children).filter((child): child is ChipLike => child.localName === CHIP_TAG);

/**
 * The chips `host` belongs to, in DOM order: the `au-chip` children of its parent element, or, when
 * the parent is an `li`, the `au-chip` children of the sibling `li` elements of that list (CH-D8).
 */
function chipSet(host: HTMLElement): ChipLike[] {
  const parent = host.parentElement;
  if (!parent) return [];
  const list = parent.localName === 'li' ? parent.parentElement : null;
  if (!list) return chipChildren(parent);
  return Array.from(list.children)
    .filter((item) => item.localName === 'li')
    .flatMap(chipChildren);
}

/** Connected, not removed, not disabled, displayed, and it has a button to focus. */
function isReachable(chip: ChipLike): boolean {
  return (
    chip.isConnected &&
    chip.removed !== true &&
    chip.disabled !== true &&
    chip.getClientRects().length > 0 &&
    chip.shadowRoot?.querySelector('button') != null
  );
}

/**
 * The chip that should take focus when `host` goes away: the next reachable chip of its set in DOM
 * order, else the previous one, else `null` (CH-D8). Call it before the removal starts, so a
 * handler that deletes the element at once does not hide the answer.
 */
export function findNeighborChip(host: HTMLElement): HTMLElement | null {
  const set = chipSet(host);
  const index = set.indexOf(host as ChipLike);
  if (index === -1) return null;
  for (let next = index + 1; next < set.length; next += 1) {
    const candidate = set[next] as ChipLike;
    if (isReachable(candidate)) return candidate;
  }
  for (let previous = index - 1; previous >= 0; previous -= 1) {
    const candidate = set[previous] as ChipLike;
    if (isReachable(candidate)) return candidate;
  }
  return null;
}
