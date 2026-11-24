import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Warnings are cached per document and the document is shared by the whole file. This file has
 * no warning-count criterion (those are in `au-divider.warnings.spec.tsx`), so `console.warn` is
 * silenced for the invalid values some cases use.
 */

type DividerHost = HTMLElement & {
  orientation: string;
  decorative: boolean;
  inset?: string | undefined;
  align: string;
};

function expectRegistered(): void {
  expect(
    customElements.get('au-divider'),
    'au-divider must be a registered custom element',
  ).toBeDefined();
}

async function renderDivider(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as DividerHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-divider must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const part = (root: HTMLElement, name: string): HTMLElement => {
  const found = shadow(root).querySelector<HTMLElement>(`[part~="${name}"]`);
  expect(found, `[part~="${name}"] must exist`).not.toBeNull();
  return found as HTMLElement;
};

const lines = (root: HTMLElement): HTMLElement[] =>
  Array.from(shadow(root).querySelectorAll<HTMLElement>('[part~="line"]'));

/** `slotchange` as the browser fires it, from the default slot, built from the document's own constructor. */
function fireSlotchange(root: HTMLElement): void {
  const slot = shadow(root).querySelector('slot:not([name])') as HTMLElement;
  expect(slot, 'the default slot must exist').toBeTruthy();
  const EventConstructor = slot.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  slot.dispatchEvent(new EventConstructor('slotchange'));
}

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const divider of Array.from(document.querySelectorAll('au-divider'))) divider.remove();
});

describe('Given au-divider defaults', () => {
  it('AC-6.DV1 When rendered with no attributes, Then the host reflects its defaults and has no owned attributes', async () => {
    const { root } = await renderDivider('<au-divider></au-divider>');
    expect(root).toHaveAttribute('orientation', 'horizontal');
    expect(root).toHaveAttribute('align', 'center');
    for (const attribute of ['labelled', 'inset', 'decorative']) {
      expect(root, `the host must not have ${attribute}`).not.toHaveAttribute(attribute);
    }
  });

  it('AC-6.DV1 When rendered with no attributes, Then the base is a separator with a hidden label slot between two aria-hidden lines', async () => {
    const { root } = await renderDivider('<au-divider></au-divider>');
    const base = part(root, 'base');
    expect(base).toHaveAttribute('role', 'separator');
    expect(base).not.toHaveAttribute('aria-orientation');
    expect(base).not.toHaveAttribute('aria-labelledby');

    const label = part(root, 'label');
    expect(label).toHaveAttribute('id', 'label');
    expect(label).toHaveAttribute('hidden');
    expect(label.querySelector('slot:not([name])')).not.toBeNull();

    const found = lines(root);
    expect(found).toHaveLength(2);
    for (const line of found) expect(line).toHaveAttribute('aria-hidden', 'true');
    expect(part(root, 'line-start')).toBe(found[0]);
    expect(part(root, 'line-end')).toBe(found[1]);
    expect(Array.from(base.children)).toEqual([found[0], label, found[1]]);
  });
});

describe('Given au-divider orientation', () => {
  it('AC-6.DV2 When vertical, Then the base has aria-orientation="vertical"', async () => {
    const { root } = await renderDivider('<au-divider orientation="vertical"></au-divider>');
    expect(part(root, 'base')).toHaveAttribute('aria-orientation', 'vertical');
    expect(root).toHaveAttribute('orientation', 'vertical');
  });

  it('AC-6.DV2 When orientation is set back to horizontal, Then aria-orientation is removed', async () => {
    const { root, waitForChanges } = await renderDivider(
      '<au-divider orientation="vertical"></au-divider>',
    );
    root.orientation = 'horizontal';
    await waitForChanges();
    expect(part(root, 'base')).not.toHaveAttribute('aria-orientation');
    expect(root).toHaveAttribute('orientation', 'horizontal');
  });
});

describe('Given au-divider label', () => {
  it('AC-6.DV3 When the default slot has text, Then the host is labelled and the base is named by the label', async () => {
    const { root } = await renderDivider('<au-divider>Or</au-divider>');
    expect(root).toHaveAttribute('labelled');
    expect(part(root, 'base')).toHaveAttribute('aria-labelledby', 'label');
    expect(part(root, 'label')).not.toHaveAttribute('hidden');
    expect(part(root, 'label')).toHaveAttribute('id', 'label');
  });

  it('AC-6.DV3 When the default slot has only whitespace, Then the divider is unlabelled', async () => {
    const { root } = await renderDivider('<au-divider>   </au-divider>');
    expect(root).not.toHaveAttribute('labelled');
    expect(part(root, 'base')).not.toHaveAttribute('aria-labelledby');
    expect(part(root, 'label')).toHaveAttribute('hidden');
  });

  it('AC-6.DV3 When a span is appended and slotchange fires, Then it becomes labelled, and unlabelled again when removed', async () => {
    const { root, waitForChanges } = await renderDivider('<au-divider></au-divider>');
    expect(root).not.toHaveAttribute('labelled');

    const span = document.createElement('span');
    span.textContent = 'Section';
    root.append(span);
    fireSlotchange(root);
    await waitForChanges();
    expect(root).toHaveAttribute('labelled');
    expect(part(root, 'base')).toHaveAttribute('aria-labelledby', 'label');
    expect(part(root, 'label')).not.toHaveAttribute('hidden');

    span.remove();
    fireSlotchange(root);
    await waitForChanges();
    expect(root).not.toHaveAttribute('labelled');
    expect(part(root, 'base')).not.toHaveAttribute('aria-labelledby');
    expect(part(root, 'label')).toHaveAttribute('hidden');
  });
});

describe('Given a decorative au-divider', () => {
  it('AC-6.DV4 When decorative and unlabelled, Then the base has no role, orientation or name, also when vertical', async () => {
    for (const markup of [
      '<au-divider decorative></au-divider>',
      '<au-divider decorative orientation="vertical"></au-divider>',
    ]) {
      const { root } = await renderDivider(markup);
      const base = part(root, 'base');
      expect(base, markup).not.toHaveAttribute('role');
      expect(base, markup).not.toHaveAttribute('aria-orientation');
      expect(base, markup).not.toHaveAttribute('aria-labelledby');
      expect(root, markup).toHaveAttribute('decorative');
    }
  });

  it('AC-6.DV4 When decorative with the label Or, Then the label stays visible text and the lines stay aria-hidden', async () => {
    const { root } = await renderDivider('<au-divider decorative>Or</au-divider>');
    const base = part(root, 'base');
    expect(base).not.toHaveAttribute('role');
    expect(base).not.toHaveAttribute('aria-labelledby');
    const label = part(root, 'label');
    expect(label).not.toHaveAttribute('hidden');
    expect(label).not.toHaveAttribute('aria-hidden');
    expect(root).toHaveAttribute('labelled');
    for (const line of lines(root)) expect(line).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('Given au-divider inset and align', () => {
  it('AC-6.DV5 When inset="both" and align="start" with a label, Then the host reflects both', async () => {
    const { root } = await renderDivider('<au-divider inset="both" align="start">Or</au-divider>');
    expect(root).toHaveAttribute('inset', 'both');
    expect(root).toHaveAttribute('align', 'start');
  });

  it('AC-6.DV5 When inset="none", Then the written value is reflected and the inset warning is logged', async () => {
    const warn = vi.mocked(console.warn);
    const { root } = await renderDivider('<au-divider inset="none"></au-divider>');
    expect(root).toHaveAttribute('inset', 'none');
    const messages = warn.mock.calls.map((call: unknown[]) => String(call[0]));
    expect(messages.filter((m) => m.includes('au-divider') && m.includes('inset'))).toHaveLength(1);
  });
});

describe('Given au-divider as a passive element', () => {
  it('AC-6.DV6 When orientation, label, inset and decorative change, Then the host dispatches no event', async () => {
    const { root, waitForChanges } = await renderDivider('<au-divider></au-divider>');
    const dispatch = vi.spyOn(root, 'dispatchEvent');

    root.orientation = 'vertical';
    await waitForChanges();
    root.append('Label');
    fireSlotchange(root);
    await waitForChanges();
    root.inset = 'both';
    await waitForChanges();
    root.decorative = true;
    await waitForChanges();

    expect(dispatch.mock.calls.map((call: unknown[]) => (call[0] as Event).type)).toEqual([]);
  });
});
