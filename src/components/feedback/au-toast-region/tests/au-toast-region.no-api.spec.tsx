import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

const REGISTRY = Symbol.for('@re-code/aurora/toast-region');

afterEach(() => {
  for (const region of Array.from(document.querySelectorAll('au-toast-region'))) region.remove();
  Reflect.deleteProperty(document, REGISTRY);
  vi.restoreAllMocks();
});

describe('Given au-toast-region without the Popover API', () => {
  // The Popover API warning and the second-region warning are each logged once per document, so
  // this assertion must be the first render of this file (docs/TESTING.md).
  it('AC-4.Q10 When two regions render, Then neither has popover, and one warning names the Popover API and one names the second region', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(
      customElements.get('au-toast-region'),
      'au-toast-region must be a registered custom element',
    ).toBeDefined();

    const { root, waitForChanges } = await render(
      '<div><au-toast-region></au-toast-region><au-toast-region></au-toast-region></div>',
    );
    await waitForChanges();

    const regions = Array.from(root?.querySelectorAll('au-toast-region') ?? []);
    expect(regions.length).toBe(2);
    for (const region of regions) expect(region.hasAttribute('popover')).toBe(false);

    const messages = warn.mock.calls.map((call) => String(call[0]));
    const popoverWarnings = messages.filter((message) => message.includes('Popover API'));
    const secondWarnings = messages.filter((message) => message.includes('second'));
    expect(popoverWarnings.length).toBe(1);
    expect(popoverWarnings[0]).toContain('au-toast-region');
    expect(secondWarnings.length).toBe(1);
    expect(secondWarnings[0]).toContain('au-toast-region');
    expect(messages.length).toBe(2);
  });
});
