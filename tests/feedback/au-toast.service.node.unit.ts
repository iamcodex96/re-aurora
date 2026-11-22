// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { showToast } from '../../src/components/feedback/au-toast/au-toast.service';

describe('Given the au-toast service in an environment without a document', () => {
  it('AC-4.Q8 When showToast is called, Then it does not throw and returns an inert handle with a generated id', () => {
    expect(typeof document).toBe('undefined');

    let handle: ReturnType<typeof showToast> | undefined;
    expect(() => {
      handle = showToast({ message: 'x' });
    }).not.toThrow();

    expect(handle?.id.startsWith('au-toast-')).toBe(true);
    expect(() => handle?.dismiss()).not.toThrow();
    expect(() => handle?.dismiss()).not.toThrow();
  });

  it('AC-4.Q8 When showToast is called with a key, Then the id is the key', () => {
    expect(showToast({ message: 'x', key: 'k' }).id).toBe('k');
  });

  it('AC-4.Q8 When showToast is called twice without a key, Then the generated ids differ', () => {
    expect(showToast({ message: 'x' }).id).not.toBe(showToast({ message: 'x' }).id);
  });
});
