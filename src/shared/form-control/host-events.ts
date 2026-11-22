/**
 * Dispatches the composed, bubbling `change` event a form control forwards from
 * its host. The constructor comes from the owning document rather than
 * defaultView so the event stays in the same DOM realm as the host, including
 * when the element is adopted into another document.
 */
export function dispatchHostChange(host: HTMLElement): void {
  const EventConstructor = host.ownerDocument.createEvent('Event').constructor as {
    new (type: string, eventInitDict?: EventInit): Event;
  };
  host.dispatchEvent(new EventConstructor('change', { bubbles: true, composed: true }));
}
