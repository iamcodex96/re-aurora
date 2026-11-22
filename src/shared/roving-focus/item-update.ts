export const ITEM_UPDATE_EVENT = 'au-item-update';

/**
 * Dispatches the internal, bubbling, non-composed item-update event an item
 * sends to its parent when a prop the parent depends on changes. The
 * constructor comes from the owning document rather than defaultView so the
 * event stays in the same DOM realm as the host.
 */
export function dispatchItemUpdate(host: HTMLElement): void {
  const EventConstructor = host.ownerDocument.createEvent('Event').constructor as {
    new (type: string, eventInitDict?: EventInit): Event;
  };
  host.dispatchEvent(new EventConstructor(ITEM_UPDATE_EVENT, { bubbles: true, composed: false }));
}
