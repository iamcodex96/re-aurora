import { afterEach, beforeEach, describe, expect, h, it, render, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';

/**
 * The degraded mode (CX-D10): the platform has no Popover API. Detection is cached per document,
 * so this configuration has its own file, and the warning-count assertion is the first render.
 */

let stub: PopoverStub;
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  stub = installPopoverStub({ api: false });
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
  for (const combobox of Array.from(document.querySelectorAll('au-combobox'))) combobox.remove();
});

async function renderCombobox(props: Record<string, unknown> = {}) {
  expect(
    customElements.get('au-combobox'),
    'au-combobox must be a registered custom element',
  ).toBeDefined();
  const result = await render(
    h('au-combobox', { label: 'Country', options: [{ value: 'a', label: 'Alpha' }], ...props }),
  );
  await result.waitForChanges();
  return result;
}

const popup = (root: HTMLElement): HTMLElement =>
  root.shadowRoot?.querySelector('[part="popup"]') as HTMLElement;

describe('Given au-combobox without the Popover API', () => {
  it('AC-7.CX1 When rendered twice, Then one warning names au-combobox and the Popover API', async () => {
    await renderCombobox();
    await renderCombobox();

    const messages = warn.mock.calls
      .map((call: unknown[]) => String(call[0]))
      .filter((message: string) => message.includes('au-combobox') && message.includes('Popover'));
    expect(messages).toHaveLength(1);
  });

  it('AC-7.CX2 When closed and then open, Then the popup renders in flow and is toggled with hidden', async () => {
    const { root, waitForChanges } = await renderCombobox();
    const host = root as HTMLElement & { open: boolean };

    expect(popup(host)).toHaveAttribute('hidden');
    host.open = true;
    await waitForChanges();

    expect(popup(host)).not.toHaveAttribute('hidden');
    expect(host.shadowRoot?.querySelectorAll('[part~="option"]')).toHaveLength(1);
    expect(stub.showPopover).not.toHaveBeenCalled();
  });
});
