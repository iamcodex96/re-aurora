/**
 * Feature detection for the overlay components (spec C2). It is the single place that decides
 * which platform features exist, so the browser tests that stub a feature (and the component specs
 * that stub the test window) aim at one spot. Support is detected, never sniffed from a user agent.
 */

export interface PopoverSupport {
  /** The Popover API exists: `HTMLElement.prototype.showPopover` is a function. */
  popover: boolean;
  /** `popover="hint"` is a valid value, so a detached element reads it back. */
  hint: boolean;
  /** CSS anchor positioning: `anchor-name` and `position-area` are supported. */
  anchor: boolean;
}

const cache = new WeakMap<Document, PopoverSupport>();

function detect(doc: Document): PopoverSupport {
  const view = doc.defaultView;
  const popover = typeof view?.HTMLElement?.prototype?.showPopover === 'function';

  let hint = false;
  if (popover) {
    const probe = doc.createElement('div');
    probe.popover = 'hint';
    hint = (probe.popover as string) === 'hint';
  }

  const supports = view?.CSS?.supports;
  const anchor =
    typeof supports === 'function' &&
    supports.call(view?.CSS, 'anchor-name: --a') &&
    supports.call(view?.CSS, 'position-area: top');

  return { popover, hint, anchor };
}

/** The platform support of a document. Computed once per document, then cached. */
export function getPopoverSupport(doc: Document = document): PopoverSupport {
  let support = cache.get(doc);
  if (!support) {
    support = detect(doc);
    cache.set(doc, support);
  }
  return support;
}
