// @vitest-environment happy-dom
import { afterAll, describe, expect, it, vi } from 'vitest';
import { showToast } from '../../src/components/feedback/au-toast/au-toast.service';
import type { ToastOptions } from '../../src/components/feedback/au-toast/au-toast.types';

interface Call {
  method: 'enqueue' | 'dismiss';
  id: string;
  options?: ToastOptions;
}

const calls: Call[] = [];

class StubRegion extends HTMLElement {
  async enqueue(id: string, options: ToastOptions): Promise<void> {
    calls.push({ method: 'enqueue', id, options });
  }

  async dismiss(id: string): Promise<void> {
    calls.push({ method: 'dismiss', id });
  }
}

afterAll(() => {
  document.querySelectorAll('au-toast-region').forEach((region) => region.remove());
});

// The service module and the warn-once rule are per document, and `au-toast-region` can be defined
// only once per file. The tests therefore run in order: first without a definition, then with it.
describe('Given the au-toast service and no au-toast-region definition', () => {
  it('AC-4.Q22 When showToast is called twice, the first handle is dismissed, and the region is defined later, Then only the second toast reaches it, with one warning', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    expect(customElements.get('au-toast-region')).toBeUndefined();

    const first = showToast({ message: 'First' });
    const second = showToast({ message: 'Second' });
    first.dismiss();
    expect(document.querySelectorAll('au-toast-region').length).toBe(1);
    expect(warn).toHaveBeenCalledTimes(1);
    const warning = String(warn.mock.calls[0]?.[0]);
    expect(warning).toContain('au-toast-region');
    expect(warning).toContain('@re-code/aurora/feedback/au-toast-region');

    customElements.define('au-toast-region', StubRegion);
    await vi.waitFor(() => expect(calls.length).toBeGreaterThan(0));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(calls).toEqual([{ method: 'enqueue', id: second.id, options: { message: 'Second' } }]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
});

describe('Given the au-toast service and a defined au-toast-region', () => {
  it('AC-4.Q22 When two calls share a key, Then both handles have that id and the region receives two enqueue calls in call order', async () => {
    calls.length = 0;

    const one = showToast({ key: 'k', message: 'One' });
    const two = showToast({ key: 'k', message: 'Two' });

    expect(one.id).toBe('k');
    expect(two.id).toBe('k');
    await vi.waitFor(() => expect(calls.length).toBe(2));
    expect(calls.map((call) => [call.method, call.id, call.options?.message])).toEqual([
      ['enqueue', 'k', 'One'],
      ['enqueue', 'k', 'Two'],
    ]);
  });

  it('AC-4.Q22 When a handle is dismissed after its toast was forwarded, Then the region receives a dismiss with its id', async () => {
    calls.length = 0;
    const handle = showToast({ message: 'Later' });
    await vi.waitFor(() => expect(calls.length).toBe(1));

    handle.dismiss();
    handle.dismiss();

    await vi.waitFor(() => expect(calls.length).toBe(2));
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls.map((call) => [call.method, call.id])).toEqual([
      ['enqueue', handle.id],
      ['dismiss', handle.id],
    ]);
  });
});
