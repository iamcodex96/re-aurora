/**
 * Finding the topmost modal dialog, and checking that an element is inside it (spec R11). The
 * region uses it to move into a modal dialog, because a modal makes everything outside it inert and
 * the top layer alone does not escape that. It reads only the platform (`:modal`, the focus chain,
 * `assignedSlot` and shadow hosts), so it works with any dialog and imports nothing from `overlays`.
 */

const isDialog = (element: Element | null): element is HTMLDialogElement =>
  element?.tagName === 'DIALOG';

const matchesModal = (element: Element): boolean => {
  try {
    return element.matches(':modal');
  } catch {
    return false;
  }
};

/** The focused element, through open shadow roots. */
export function deepActiveElement(doc: Document): Element | null {
  let active: Element | null = doc.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active;
}

/** The next element up the flat tree: the assigned slot, else the parent, else the shadow host. */
export function flatParent(element: Element): Element | null {
  if (element.assignedSlot) return element.assignedSlot;
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode() as Partial<ShadowRoot>;
  return root.host ?? null;
}

/** True when `ancestor` is reached by walking `element` up the flat tree. */
export function isInFlatTree(element: Element, ancestor: Element): boolean {
  for (let node = flatParent(element); node; node = flatParent(node)) {
    if (node === ancestor) return true;
  }
  return false;
}

/**
 * The topmost modal dialog: the first `:modal` dialog on the deep focus chain, else the last
 * light-DOM `dialog:modal`, else none. The nested case works because a nested dialog takes focus.
 */
export function resolveModalDialog(doc: Document): HTMLDialogElement | undefined {
  for (let node = deepActiveElement(doc); node; node = flatParent(node)) {
    if (isDialog(node) && matchesModal(node)) return node;
  }
  try {
    return Array.from(doc.querySelectorAll<HTMLDialogElement>('dialog:modal')).at(-1);
  } catch {
    return undefined;
  }
}

/**
 * Where to append the region so that it becomes a flat-tree descendant of `dialog`: the dialog
 * itself when it is in the light DOM, else the host of the shadow root that contains it.
 */
export function insertionHost(dialog: HTMLDialogElement): Element {
  const root = dialog.getRootNode() as Partial<ShadowRoot>;
  return root.host ?? dialog;
}
