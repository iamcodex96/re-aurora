import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document and the document is shared by the whole file. This file has no
 * warning-count criterion (those are in `au-accordion.warnings.spec.tsx`), so `console.warn` is
 * silenced for the invalid heading levels some cases use.
 */

type ItemHost = HTMLElement & {
  open: boolean;
  disabled: boolean;
  headingLevel: number | string;
};

async function renderItem(markup: string) {
  expect(
    customElements.get('au-accordion-item'),
    'au-accordion-item must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as ItemHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-accordion-item must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const detailsOf = (root: HTMLElement): HTMLElement => {
  const details = shadow(root).querySelector<HTMLElement>('details[part="details"]');
  expect(details, 'details[part=details] must exist').not.toBeNull();
  return details as HTMLElement;
};

const summaryOf = (root: HTMLElement): HTMLElement => {
  const summary = detailsOf(root).querySelector<HTMLElement>('summary[part="summary"]');
  expect(summary, 'summary[part=summary] must be inside the details').not.toBeNull();
  return summary as HTMLElement;
};

/** An event built from the target's own document, as the browser would deliver it. */
function eventOn(target: Element, type: string, init: EventInit = {}): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  return new EventConstructor(type, init);
}

/** The platform `toggle`: not bubbling, not composed, not cancelable. */
const dispatchToggle = (details: Element): void => {
  details.dispatchEvent(eventOn(details, 'toggle'));
};

/** What the browser does to the inner details: the IDL `open` reflects the attribute. */
const setNativeOpen = (details: Element, open: boolean): void => {
  if (open) details.setAttribute('open', '');
  else details.removeAttribute('open');
};

/**
 * Runs `change` with the details' own `toggle` events held back, as a browser coalesces the toggles
 * of changes made in one task into the single event that follows. happy-dom 21 dispatches `toggle`
 * synchronously on every `open` change instead, so the coalescing is reproduced by dropping those.
 */
function withoutNativeToggle(details: Element, change: () => void): void {
  const original = details.dispatchEvent;
  details.dispatchEvent = (event: Event): boolean =>
    event.type === 'toggle' ? true : original.call(details, event);
  try {
    change();
  } finally {
    details.dispatchEvent = original;
  }
}

/** A cancelable click dispatched on a control (never `.click()`, so a prevented one is observable). */
function click(target: Element): Event {
  const event = eventOn(target, 'click', { bubbles: true, composed: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

interface Recorded {
  event: Event;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  target: string;
}

const cleanups: Array<() => void> = [];

/**
 * Records the events of one type on the document, by identity: happy-dom re-enters `dispatchEvent`
 * while it propagates across a shadow root, so a listener can run twice for one event.
 */
function listen(type: string): Recorded[] {
  const seen = new Set<Event>();
  const recorded: Recorded[] = [];
  const listener = (event: Event): void => {
    if (seen.has(event)) return;
    seen.add(event);
    recorded.push({
      event,
      detail: (event as CustomEvent).detail,
      bubbles: event.bubbles,
      composed: event.composed,
      cancelable: event.cancelable,
      target: (event.target as HTMLElement | null)?.id ?? '',
    });
  };
  document.addEventListener(type, listener);
  cleanups.push(() => document.removeEventListener(type, listener));
  return recorded;
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  for (const cleanup of cleanups.splice(0)) cleanup();
  vi.restoreAllMocks();
  for (const item of Array.from(document.querySelectorAll('au-accordion-item'))) item.remove();
});

const ITEM = '<au-accordion-item><span slot="heading">Q</span><p>A</p></au-accordion-item>';

describe('Given a standalone au-accordion-item', () => {
  it('AC-6.AD1 When rendered, Then details[part=details] is closed, has no name and holds the summary and the content', async () => {
    const { root } = await renderItem(ITEM);
    const details = detailsOf(root);
    expect(details).not.toHaveAttribute('open');
    expect(details).not.toHaveAttribute('name');
    const [summary, content] = Array.from(details.children);
    expect(summary?.matches('summary[part="summary"]')).toBe(true);
    expect(content?.matches('div[part="content"]')).toBe(true);
    expect(content?.querySelector('slot:not([name])')).not.toBeNull();
    expect(details.children).toHaveLength(2);
  });

  it('AC-6.AD1 When rendered, Then the summary has no aria-disabled and holds the h3 heading with the heading slot, then the hidden chevron', async () => {
    const { root } = await renderItem(ITEM);
    const summary = summaryOf(root);
    expect(summary).not.toHaveAttribute('aria-disabled');
    const [heading, chevron] = Array.from(summary.children);
    expect(heading?.matches('h3[part="heading"]')).toBe(true);
    expect(heading?.querySelector('slot[name="heading"]')).not.toBeNull();
    expect(chevron?.matches('svg[part="chevron"]')).toBe(true);
    expect(chevron).toHaveAttribute('aria-hidden', 'true');
    expect(chevron).toHaveAttribute('focusable', 'false');
    expect(summary.children).toHaveLength(2);
  });

  it('AC-6.AD1 When rendered, Then the host has no role and reflects open and disabled as absent', async () => {
    const { root } = await renderItem(ITEM);
    expect(root).not.toHaveAttribute('role');
    expect(root).not.toHaveAttribute('open');
    expect(root).not.toHaveAttribute('disabled');
  });
});

describe('Given au-accordion-item heading-level', () => {
  it.each([
    ['5', 'h5'],
    ['1', 'h1'],
    ['6', 'h6'],
  ])('AC-6.AD2 When heading-level is %s, Then the heading is an %s', async (level, tag) => {
    const { root } = await renderItem(
      `<au-accordion-item heading-level="${level}"><span slot="heading">Q</span></au-accordion-item>`,
    );
    const heading = summaryOf(root).querySelector('[part="heading"]');
    expect(heading?.tagName.toLowerCase()).toBe(tag);
  });

  it('AC-6.AD2 When heading-level changes from 2 to 4, Then the h2 is replaced by an h4 that still holds the slot', async () => {
    const { root, waitForChanges } = await renderItem(
      '<au-accordion-item heading-level="2"><span slot="heading">Q</span></au-accordion-item>',
    );
    expect(summaryOf(root).querySelector('h2[part="heading"]')).not.toBeNull();
    root.headingLevel = 4;
    await waitForChanges();
    const summary = summaryOf(root);
    expect(summary.querySelector('h2')).toBeNull();
    const heading = summary.querySelector('h4[part="heading"]');
    expect(heading).not.toBeNull();
    expect(heading?.querySelector('slot[name="heading"]')).not.toBeNull();
  });

  it('AC-6.AD2 When heading-level is 9, Then the heading is an h3', async () => {
    const { root } = await renderItem(
      '<au-accordion-item heading-level="9"><span slot="heading">Q</span></au-accordion-item>',
    );
    expect(summaryOf(root).querySelector('h3[part="heading"]')).not.toBeNull();
    expect(summaryOf(root).querySelector('h9')).toBeNull();
  });
});

describe('Given au-accordion-item open and au-toggle', () => {
  it('AC-6.AD3 When open is set from code, Then details opens, the host reflects it and one au-toggle is recorded with the new state', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(ITEM);
    root.open = true;
    await waitForChanges();
    expect(detailsOf(root)).toHaveAttribute('open');
    expect(root).toHaveAttribute('open');
    expect(toggles).toHaveLength(1);
    expect(toggles[0]?.detail).toEqual({ open: true });
    expect(toggles[0]?.bubbles).toBe(true);
    expect(toggles[0]?.composed).toBe(true);
    expect(toggles[0]?.cancelable).toBe(false);
  });

  it('AC-6.AD3 When the native toggle then arrives with details already open, Then no second au-toggle is recorded', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(ITEM);
    root.open = true;
    await waitForChanges();
    dispatchToggle(detailsOf(root));
    await waitForChanges();
    expect(toggles).toHaveLength(1);
    expect(root.open).toBe(true);
  });

  it('AC-6.AD3 When open is set back to false, Then au-toggle is recorded with open false', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(ITEM);
    root.open = true;
    await waitForChanges();
    root.open = false;
    await waitForChanges();
    expect(detailsOf(root)).not.toHaveAttribute('open');
    expect(toggles.map((recorded) => recorded.detail)).toEqual([{ open: true }, { open: false }]);
  });

  it('AC-6.AD4 When the inner details opens and the native toggle arrives, Then open is true and one au-toggle is recorded', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(ITEM);
    const details = detailsOf(root);
    setNativeOpen(details, true);
    dispatchToggle(details);
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(root).toHaveAttribute('open');
    expect(toggles).toHaveLength(1);
    expect(toggles[0]?.detail).toEqual({ open: true });
  });

  it('AC-6.AD4 When the inner details closes and opens again before one toggle arrives, Then no au-toggle is recorded', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(ITEM);
    const details = detailsOf(root);
    setNativeOpen(details, true);
    dispatchToggle(details);
    await waitForChanges();
    expect(toggles).toHaveLength(1);

    withoutNativeToggle(details, () => {
      setNativeOpen(details, false);
      setNativeOpen(details, true);
    });
    dispatchToggle(details);
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(toggles).toHaveLength(1);
  });

  it('AC-6.AD4 When the item is open at its first render, Then no au-toggle is recorded', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(
      '<au-accordion-item open><span slot="heading">Q</span><p>A</p></au-accordion-item>',
    );
    expect(detailsOf(root)).toHaveAttribute('open');
    dispatchToggle(detailsOf(root));
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(toggles).toHaveLength(0);
  });
});

describe('Given a disabled au-accordion-item', () => {
  const DISABLED =
    '<au-accordion-item disabled><span slot="heading">Q</span><p>A</p></au-accordion-item>';

  it('AC-6.AD5 When disabled, Then the summary has aria-disabled true and a cancelable click is prevented', async () => {
    const { root } = await renderItem(DISABLED);
    expect(summaryOf(root)).toHaveAttribute('aria-disabled', 'true');
    const event = click(summaryOf(root));
    expect(event.defaultPrevented).toBe(true);
  });

  it('AC-6.AD5 When open is set from code on a disabled item, Then it opens and one au-toggle is recorded', async () => {
    const toggles = listen('au-toggle');
    const { root, waitForChanges } = await renderItem(DISABLED);
    root.open = true;
    await waitForChanges();
    expect(detailsOf(root)).toHaveAttribute('open');
    expect(root.open).toBe(true);
    expect(toggles).toHaveLength(1);
    expect(toggles[0]?.detail).toEqual({ open: true });
  });

  it('AC-6.AD5 When the inner details of a disabled item opens by a platform opening, Then open is true and not reverted', async () => {
    const { root, waitForChanges } = await renderItem(DISABLED);
    const details = detailsOf(root);
    setNativeOpen(details, true);
    dispatchToggle(details);
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(details).toHaveAttribute('open');
  });

  it('AC-6.AD5 When disabled is removed, Then aria-disabled is gone and a click is not prevented', async () => {
    const { root, waitForChanges } = await renderItem(DISABLED);
    root.disabled = false;
    await waitForChanges();
    expect(summaryOf(root)).not.toHaveAttribute('aria-disabled');
    expect(click(summaryOf(root)).defaultPrevented).toBe(false);
  });
});

describe('Given au-accordion-item and its parent', () => {
  it('AC-6.AD6 When open and then disabled change, Then au-item-update is dispatched once after each, bubbling and not composed, with no detail', async () => {
    const updates = listen('au-item-update');
    const { root, waitForChanges } = await renderItem(ITEM);
    expect(updates).toHaveLength(0);
    root.open = true;
    await waitForChanges();
    expect(updates).toHaveLength(1);
    root.disabled = true;
    await waitForChanges();
    expect(updates).toHaveLength(2);
    for (const update of updates) {
      expect(update.bubbles).toBe(true);
      expect(update.composed).toBe(false);
      expect(update.detail ?? null).toBeNull();
    }
  });

  it('AC-6.AD6 When heading-level changes, Then no au-item-update is dispatched', async () => {
    const updates = listen('au-item-update');
    const { root, waitForChanges } = await renderItem(ITEM);
    root.headingLevel = 5;
    await waitForChanges();
    expect(updates).toHaveLength(0);
  });
});
