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

describe('Given au-popover without the Popover API', () => {
  it('AC-4.P7 When two popovers render, Then neither has a popover attribute and one warning names au-popover and Popover API', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const { root, waitForChanges } = await render(
      '<div><au-popover id="a">One</au-popover><au-popover id="b">Two</au-popover></div>',
    );
    await waitForChanges();
    const [first, second] = Array.from(
      (root as HTMLElement).querySelectorAll('au-popover'),
    ) as Array<HTMLElement & { open: boolean }>;

    expect(first?.hasAttribute('popover')).toBe(false);
    expect(second?.hasAttribute('popover')).toBe(false);
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('au-popover');
    expect(String(warn.mock.calls[0]?.[0])).toContain('Popover API');

    const events: string[] = [];
    document.addEventListener('au-open', () => events.push('au-open'));
    (first as HTMLElement & { open: boolean }).open = true;
    await waitForChanges();

    expect(first).toHaveAttribute('open');
    expect(events).toEqual([]);
  });
});
