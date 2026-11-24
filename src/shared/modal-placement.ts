import { insertionHost, isInFlatTree, resolveModalDialog } from './modal-target';
import { warnOncePerDocument } from './warn-once';

/**
 * Where a transient node (the announcer host, the clipboard textarea) must be appended so that it
 * is not inert: inside the topmost modal dialog when there is one that can hold it, else in `body`
 * (spec phase5-step6-foundations F5 and F12). A dialog whose host does not slot light DOM into the
 * dialog fails the flat-tree check once, is remembered per document, and then counts as "no modal".
 */

const rejected = new WeakMap<Document, WeakSet<Element>>();

export interface Placement {
  /** The element to append to. */
  container: Element;
  /** The modal dialog the container belongs to, if the container is its insertion host. */
  dialog: HTMLDialogElement | undefined;
}

/** The placement for a node in `doc`, or `undefined` when the document has no `body`. */
export function resolvePlacement(doc: Document): Placement | undefined {
  const body = doc.body;
  if (!body) return undefined;
  const dialog = resolveModalDialog(doc);
  if (dialog && !rejected.get(doc)?.has(dialog)) {
    return { container: insertionHost(dialog), dialog };
  }
  return { container: body, dialog: undefined };
}

/**
 * Appends `node` to the placement and checks the flat tree. When the dialog cannot hold it, the
 * dialog is remembered as rejected, one warning naming `label` is logged, and `node` goes to `body`.
 * Returns true when `node` ended up in its modal dialog.
 */
export function appendPlaced(
  doc: Document,
  node: Element,
  placement: Placement,
  label: string,
): boolean {
  placement.container.append(node);
  const { dialog } = placement;
  if (!dialog) return false;
  if (isInFlatTree(node, dialog)) return true;
  let set = rejected.get(doc);
  if (!set) {
    set = new WeakSet();
    rejected.set(doc, set);
  }
  set.add(dialog);
  warnOncePerDocument(
    doc,
    `${label}:flat-tree`,
    `[${label}] A modal dialog inside <${placement.container.tagName.toLowerCase()}> does not slot light-DOM content into the dialog, so it is inert while that dialog is open.`,
  );
  doc.body.append(node);
  return false;
}
