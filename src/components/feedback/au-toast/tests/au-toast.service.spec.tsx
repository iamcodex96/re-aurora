import { afterEach, beforeEach, describe, expect, it, vi } from '@stencil/vitest';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';
import { showToast } from '../au-toast.service';

const REGISTRY = Symbol.for('@re-code/aurora/toast-region');

let stub: PopoverStub;

beforeEach(() => {
  stub = installPopoverStub();
});

afterEach(() => {
  for (const region of Array.from(document.querySelectorAll('au-toast-region'))) region.remove();
  Reflect.deleteProperty(document, REGISTRY);
  stub.restore();
  vi.restoreAllMocks();
});

const regions = (): HTMLElement[] => Array.from(document.querySelectorAll('au-toast-region'));

const renderedTexts = (region: HTMLElement | undefined): string[] =>
  Array.from(region?.shadowRoot?.querySelectorAll('au-toast') ?? []).map(
    (toast) => toast.textContent?.trim() ?? '',
  );

describe('Given the au-toast service and the real au-toast-region', () => {
  it('AC-4.Q21 When showToast is called with no region in the document, Then a handle is returned at once, one region is appended to body and the toast renders; a second call creates no second region', async () => {
    expect(customElements.get('au-toast-region')).toBeDefined();
    expect(regions().length).toBe(0);

    const handle = showToast({ message: 'Hi' });

    expect(typeof handle.id).toBe('string');
    expect(handle.id.length).toBeGreaterThan(0);
    expect(regions().length).toBe(1);
    expect(regions()[0]?.parentElement).toBe(document.body);

    await customElements.whenDefined('au-toast-region');
    await vi.waitFor(() => expect(renderedTexts(regions()[0])).toEqual(['Hi']));

    showToast({ message: 'Again' });
    expect(regions().length).toBe(1);
    await vi.waitFor(() => expect(renderedTexts(regions()[0])).toEqual(['Hi', 'Again']));
  });

  it('AC-4.Q21 When a region is already in markup, Then it is used and none is created', async () => {
    const region = document.createElement('au-toast-region');
    document.body.append(region);
    await customElements.whenDefined('au-toast-region');

    showToast({ message: 'In markup' });

    expect(regions().length).toBe(1);
    await vi.waitFor(() => expect(renderedTexts(region)).toEqual(['In markup']));
  });

  it('AC-4.Q21 When showToast is called with a whitespace message, Then it warns naming showToast, shows nothing and the handle is inert', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const handle = showToast({ message: '  ' });

    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('showToast');
    expect(typeof handle.id).toBe('string');
    expect(() => handle.dismiss()).not.toThrow();
    expect(regions().length).toBe(0);
  });
});
