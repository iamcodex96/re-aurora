type PopoverHost = HTMLElement & { showPopover(): void };

/** True when the Popover API exists (R14, as C2). The region needs no other feature. */
export const supportsPopover = (doc: Document): boolean =>
  typeof doc.defaultView?.HTMLElement?.prototype?.showPopover === 'function';

/** Writes `popover="manual"` and shows the popover, unless it is already open. Safe to call after every move (S17). */
export function showRegionPopover(host: HTMLElement): void {
  if (host.getAttribute('popover') !== 'manual') host.setAttribute('popover', 'manual');
  let open = false;
  try {
    open = host.matches(':popover-open');
  } catch {
    // An engine that cannot parse the pseudo-class has no open popover to detect.
  }
  if (open) return;
  try {
    (host as PopoverHost).showPopover();
  } catch {
    // Not connected, or the browser refused. The stylesheet guard keeps the region hidden then.
  }
}
