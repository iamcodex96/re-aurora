import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';

let stub: PopoverStub;

beforeEach(() => {
  // The Popover API is reported missing: `showPopover` is not installed.
  stub = installPopoverStub({ api: false });
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
});

describe('Given au-tooltip without the Popover API', () => {
  it('AC-4.T3 When two tooltips render, Then they keep role tooltip, have no popover attribute, and one warning names au-tooltip and Popover API', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root, waitForChanges } = await render(
      '<div><button id="a" aria-describedby="one">A</button><au-tooltip id="one" for="a">One</au-tooltip><button id="b" aria-describedby="two">B</button><au-tooltip id="two" for="b">Two</au-tooltip></div>',
    );
    await waitForChanges();
    const tooltips = Array.from((root as HTMLElement).querySelectorAll('au-tooltip'));

    expect(tooltips).toHaveLength(2);
    for (const tooltip of tooltips) {
      expect(tooltip).toHaveAttribute('role', 'tooltip');
      expect(tooltip.hasAttribute('popover')).toBe(false);
    }
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-tooltip');
    expect(String(warn.mock.calls[0]?.[0])).toContain('Popover API');
  });
});
