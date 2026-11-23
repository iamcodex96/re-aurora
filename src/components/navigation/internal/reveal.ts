/**
 * Scroll reveal shared by `au-sidebar-nav` and (later) `au-toc` (spec N9). It scrolls only the
 * nearest scroll-container ancestor of the target, never the document, and always instantly, so the
 * page does not jump and reduced motion is honored without a media query.
 */

/**
 * New scrollTop that brings [itemTop, itemTop + itemHeight] into [0, containerHeight] with the
 * nearest edge, all in the container's coordinates relative to its current scroll position.
 * Unchanged when already fully visible; aligns the item's top when it is taller than the container.
 */
export function revealScrollTop(input: {
  scrollTop: number;
  containerHeight: number;
  itemTop: number; // item top minus container top (client rects)
  itemHeight: number;
  margin: number; // extra space kept around the item, >= 0
}): number {
  const { scrollTop, containerHeight, itemTop, itemHeight, margin } = input;
  const top = itemTop - margin;
  const bottom = itemTop + itemHeight + margin;
  let delta = 0;
  if (itemHeight + 2 * margin > containerHeight || top < 0) delta = top;
  else if (bottom > containerHeight) delta = bottom - containerHeight;
  return Math.max(0, scrollTop + delta);
}

/** The parent in the flat tree: the slot an element is assigned to, else its parent or shadow host. */
function flatParent(element: Element): Element | null {
  if (element.assignedSlot) return element.assignedSlot;
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

function scrollsVertically(element: Element): boolean {
  const { overflowY } = getComputedStyle(element);
  return /^(auto|scroll|overlay)$/.test(overflowY) && element.scrollHeight > element.clientHeight;
}

/**
 * Nearest ancestor in the flat tree (crossing shadow roots and slots) whose overflow-y is auto,
 * scroll or overlay and whose scrollHeight > clientHeight; null at the document scrolling element.
 */
export function findScrollContainer(element: Element): Element | null {
  const doc = element.ownerDocument;
  for (let node = flatParent(element); node; node = flatParent(node)) {
    if (node === doc.scrollingElement || node === doc.documentElement || node === doc.body) {
      return null;
    }
    if (scrollsVertically(node)) return node;
  }
  return null;
}

/** Applies revealScrollTop to findScrollContainer(element), instantly. No-op when null. */
export function revealInScrollContainer(element: Element, margin = 0): void {
  const container = findScrollContainer(element);
  if (!container) return;
  const item = element.getBoundingClientRect();
  const next = revealScrollTop({
    scrollTop: container.scrollTop,
    containerHeight: container.clientHeight,
    itemTop: item.top - container.getBoundingClientRect().top,
    itemHeight: item.height,
    margin: Math.max(0, margin),
  });
  if (next !== container.scrollTop) container.scrollTo({ top: next, behavior: 'instant' });
}
