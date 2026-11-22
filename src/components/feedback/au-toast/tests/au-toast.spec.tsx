import { describe, expect, it, render } from '@stencil/vitest';

type DecorativeIcon = HTMLElement & { decorative?: boolean };
type ToastHost = HTMLElement & { variant: string; dismissLabel?: string; actionLabel?: string };

const VARIANT_ICONS = [
  ['info', 'info'],
  ['success', 'circle-check'],
  ['warning', 'triangle-alert'],
  ['danger', 'octagon-alert'],
] as const;

/** Fails fast and clearly when the component is not registered, instead of waiting for a hydration that never comes. */
function expectRegistered(): void {
  expect(
    customElements.get('au-toast'),
    'au-toast must be a registered custom element',
  ).toBeDefined();
}

async function renderToast(attributes = '', content = 'File stored') {
  expectRegistered();
  const result = await render(`<au-toast ${attributes}>${content}</au-toast>`);
  await result.waitForChanges();
  return { ...result, root: result.root as ToastHost };
}

const part = (root: HTMLElement, name: string): HTMLElement => {
  const element = root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  expect(element, `au-toast must render [part="${name}"] inside Shadow DOM`).toBeTruthy();
  return element as HTMLElement;
};

const maybePart = (root: HTMLElement, name: string): HTMLElement | null =>
  root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;

interface Recorded {
  type: string;
  detail: unknown;
  bubbles: boolean;
  composed: boolean;
  cancelable: boolean;
  tag: string;
}

/** Record events at the document, with the properties the contract documents. */
function record(types: string[]): Recorded[] {
  const events: Recorded[] = [];
  for (const type of types) {
    document.addEventListener(type, (event) => {
      events.push({
        type: event.type,
        detail: (event as CustomEvent).detail,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        tag: (event.target as Element).tagName.toLowerCase(),
      });
    });
  }
  return events;
}

describe('Given au-toast', () => {
  it('AC-4.N1 When rendered with no attributes, Then it is an info toast with the documented parts and no roles', async () => {
    const { root } = await renderToast();

    expect(root).toHaveAttribute('variant', 'info');
    expect(root.hasAttribute('role')).toBe(false);

    const toast = part(root, 'toast');
    expect(toast.querySelector('[part="icon"]')).toBeTruthy();
    const content = toast.querySelector('[part="content"]');
    expect(content).toBeTruthy();
    expect(content?.querySelector('[part="title"] slot[name="title"]')).toBeTruthy();
    expect(content?.querySelector('[part="message"] slot:not([name])')).toBeTruthy();

    const dismiss = part(root, 'dismiss');
    expect(dismiss.tagName.toLowerCase()).toBe('button');
    expect(dismiss).toHaveAttribute('type', 'button');
    expect(dismiss).toHaveAttribute('aria-label', 'Dismiss');
    const icon = dismiss.querySelector('au-icon');
    expect(icon).toHaveAttribute('icon', 'x');
    // Stencil sets the non-reflected `decorative` prop on au-icon as a property, not an attribute.
    expect((icon as DecorativeIcon).decorative).toBe(true);

    expect(root.shadowRoot?.querySelectorAll('[role], [aria-live]').length).toBe(0);
    expect(maybePart(root, 'action')).toBeNull();
  });

  for (const [variant, iconName] of VARIANT_ICONS) {
    it(`AC-4.N2 When variant is ${variant}, Then the icon is ${iconName} and the toast has the toast--${variant} class`, async () => {
      const { root } = await renderToast(`variant="${variant}"`);

      const icons = part(root, 'icon').querySelectorAll('au-icon');
      expect(icons.length).toBe(1);
      expect(icons[0]).toHaveAttribute('icon', iconName);
      expect((icons[0] as DecorativeIcon).decorative).toBe(true);
      expect(part(root, 'toast')).toHaveClass(`toast--${variant}`);
    });
  }

  it('AC-4.N2 When variant is unsupported, Then the attribute is kept and rendering falls back to info', async () => {
    const { root } = await renderToast('variant="bogus"');

    expect(root).toHaveAttribute('variant', 'bogus');
    expect(part(root, 'toast')).toHaveClass('toast--info');
    expect(part(root, 'icon').querySelector('au-icon')).toHaveAttribute('icon', 'info');
  });

  it('AC-4.N2 When dismiss-label is padded, Then the aria-label is trimmed, and whitespace falls back to Dismiss', async () => {
    const padded = await renderToast('dismiss-label="  Close  "');
    expect(part(padded.root, 'dismiss')).toHaveAttribute('aria-label', 'Close');

    const blank = await renderToast('dismiss-label="   "');
    expect(part(blank.root, 'dismiss')).toHaveAttribute('aria-label', 'Dismiss');
  });

  it('AC-4.N3 When action-label is padded, Then a native action button with the trimmed text precedes the dismiss button', async () => {
    const { root } = await renderToast('action-label="  Undo  "');

    const action = part(root, 'action');
    expect(action.tagName.toLowerCase()).toBe('button');
    expect(action).toHaveAttribute('type', 'button');
    expect(action.textContent?.trim()).toBe('Undo');
    const dismiss = part(root, 'dismiss');
    const order = action.compareDocumentPosition(dismiss);
    expect(order & 4, 'the action must come before the dismiss button in DOM order').toBeTruthy();
  });

  it('AC-4.N3 When action-label is whitespace, Then there is no action button', async () => {
    const { root } = await renderToast('action-label="   "');
    expect(maybePart(root, 'action')).toBeNull();
  });

  it('AC-4.N4 When the dismiss button is clicked, Then au-toast-request fires with reason dismiss-button, bubbling, not composed and not cancelable, and no au-before-dismiss', async () => {
    const { root } = await renderToast('action-label="Undo"');
    const events = record(['au-toast-request', 'au-before-dismiss']);

    (part(root, 'dismiss') as HTMLButtonElement).click();

    expect(events).toEqual([
      {
        type: 'au-toast-request',
        detail: { reason: 'dismiss-button' },
        bubbles: true,
        composed: false,
        cancelable: false,
        tag: 'au-toast',
      },
    ]);
  });

  it('AC-4.N4 When the action button is clicked, Then au-toast-request fires with reason action', async () => {
    const { root } = await renderToast('action-label="Undo"');
    const events = record(['au-toast-request', 'au-before-dismiss']);

    (part(root, 'action') as HTMLButtonElement).click();

    expect(events.map((event) => event.type)).toEqual(['au-toast-request']);
    expect(events[0]?.detail).toEqual({ reason: 'action' });
  });
});
