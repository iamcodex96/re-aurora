import { describe, expect, it, render } from '@stencil/vitest';

type AlertHost = HTMLElement & { variant: string; live?: string; dismissed: boolean };

const VARIANT_ROLES = [
  ['info', 'status'],
  ['success', 'status'],
  ['warning', 'status'],
  ['danger', 'alert'],
] as const;

const VARIANT_ICONS = [
  ['info', 'info'],
  ['success', 'circle-check'],
  ['warning', 'triangle-alert'],
  ['danger', 'octagon-alert'],
] as const;

/** Fails fast and clearly when the component is not registered, instead of waiting for a hydration that never comes. */
function expectRegistered(): void {
  expect(
    customElements.get('au-alert'),
    'au-alert must be a registered custom element',
  ).toBeDefined();
}

async function renderAlert(attributes = '', content = 'Saved') {
  expectRegistered();
  const result = await render(`<au-alert ${attributes}>${content}</au-alert>`);
  await result.waitForChanges();
  return { ...result, root: result.root as AlertHost };
}

const part = (root: HTMLElement, name: string): HTMLElement => {
  const element = root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  expect(element, `au-alert must render [part="${name}"] inside Shadow DOM`).toBeTruthy();
  return element as HTMLElement;
};

describe('Given au-alert', () => {
  it('AC-3.A2 When rendered with no attributes, Then it is an info status region with no host roles and no aria-live', async () => {
    const { root } = await renderAlert();

    expect(root).toHaveAttribute('variant', 'info');
    for (const attribute of ['role', 'live', 'dismissible', 'dismissed']) {
      expect(root.hasAttribute(attribute), `host must not carry ${attribute}`).toBe(false);
    }
    const body = part(root, 'body');
    expect(body).toHaveAttribute('role', 'status');
    expect(body).toHaveAttribute('aria-atomic', 'true');
    expect(root.shadowRoot?.querySelectorAll('[aria-live]').length).toBe(0);
  });

  for (const [variant, role] of VARIANT_ROLES) {
    it(`AC-3.A3 When variant is ${variant}, Then the body role is ${role} and the alert has the alert--${variant} class`, async () => {
      const { root } = await renderAlert(`variant="${variant}"`);

      expect(part(root, 'body')).toHaveAttribute('role', role);
      expect(part(root, 'alert')).toHaveClass(`alert--${variant}`);
    });
  }

  it('AC-3.A4 When variant is unsupported, Then the attribute is kept and rendering falls back to info', async () => {
    const { root } = await renderAlert('variant="bogus"');

    expect(root).toHaveAttribute('variant', 'bogus');
    expect(part(root, 'alert')).toHaveClass('alert--info');
    expect(part(root, 'body')).toHaveAttribute('role', 'status');
    expect(root.shadowRoot?.querySelector('au-icon')).toHaveAttribute('icon', 'info');
  });

  it('AC-3.A5 When live is assertive on info, Then the role is alert', async () => {
    const { root } = await renderAlert('variant="info" live="assertive"');
    expect(part(root, 'body')).toHaveAttribute('role', 'alert');
  });

  it('AC-3.A5 When live is polite on danger, Then the role is status', async () => {
    const { root } = await renderAlert('variant="danger" live="polite"');
    expect(part(root, 'body')).toHaveAttribute('role', 'status');
  });

  it('AC-3.A5 When live is off, Then the body has neither role nor aria-atomic', async () => {
    const { root } = await renderAlert('variant="danger" live="off"');
    const body = part(root, 'body');

    expect(body.hasAttribute('role')).toBe(false);
    expect(body.hasAttribute('aria-atomic')).toBe(false);
  });

  it('AC-3.A5 When live is unsupported on danger, Then the variant default role alert applies', async () => {
    const { root } = await renderAlert('variant="danger" live="bogus"');
    expect(part(root, 'body')).toHaveAttribute('role', 'alert');
  });

  for (const [variant, icon] of VARIANT_ICONS) {
    it(`AC-3.A6 When variant is ${variant}, Then the icon slot falls back to a decorative ${icon} au-icon inside the body`, async () => {
      const { root } = await renderAlert(`variant="${variant}"`);
      const iconPart = part(root, 'icon');
      const slot = iconPart.querySelector('slot[name="icon"]');

      expect(slot, 'the icon part must contain <slot name="icon">').not.toBeNull();
      const fallbackIcons = (slot as HTMLElement).querySelectorAll('au-icon');
      expect(fallbackIcons.length).toBe(1);
      expect(fallbackIcons[0]).toHaveAttribute('icon', icon);
      // Stencil sets the non-reflected `decorative` prop on au-icon as a property, not an attribute.
      expect((fallbackIcons[0] as HTMLElement & { decorative?: boolean }).decorative).toBe(true);
      expect(part(root, 'body').contains(iconPart)).toBe(true);
    });
  }

  it('AC-3.A7 When rendered, Then the body holds the title and message slots and no button exists', async () => {
    const { root } = await renderAlert();
    const body = part(root, 'body');
    const title = part(root, 'title');
    const message = part(root, 'message');

    expect(body.contains(title)).toBe(true);
    expect(body.contains(message)).toBe(true);
    expect(title.querySelector('slot[name="title"]')).not.toBeNull();
    expect(message.querySelector('slot:not([name])')).not.toBeNull();
    expect(root.shadowRoot?.querySelectorAll('button').length).toBe(0);
  });

  it('AC-3.A30 When there are no children, Then the alert is empty and the live region is still rendered', async () => {
    const { root } = await renderAlert('', '');

    expect(part(root, 'alert')).toHaveClass('alert--empty');
    expect(part(root, 'body')).toHaveAttribute('role', 'status');
  });

  it('AC-3.A30 When the only content is whitespace, Then the alert is empty', async () => {
    const { root } = await renderAlert('', '   ');

    expect(part(root, 'alert')).toHaveClass('alert--empty');
    expect(part(root, 'body')).toHaveAttribute('role', 'status');
  });

  it('AC-3.A30 When the alert has message text, Then it is not empty', async () => {
    const { root } = await renderAlert('', 'Saved');
    expect(part(root, 'alert')).not.toHaveClass('alert--empty');
  });

  it('AC-3.A30 When only a title is slotted, Then it is not empty', async () => {
    const { root } = await renderAlert('', '<span slot="title">Heads up</span>');
    expect(part(root, 'alert')).not.toHaveClass('alert--empty');
  });

  it('AC-3.A30 When content is added later and slotchange fires, Then the empty class is removed', async () => {
    const { root, waitForChanges } = await renderAlert('', '');
    expect(part(root, 'alert')).toHaveClass('alert--empty');

    root.textContent = 'Now with content';
    const slot = root.shadowRoot?.querySelector('slot:not([name])') as HTMLElement;
    const EventConstructor = slot.ownerDocument.createEvent('Event').constructor as {
      new (eventType: string, eventInitDict?: EventInit): Event;
    };
    slot.dispatchEvent(new EventConstructor('slotchange'));
    await waitForChanges();

    expect(part(root, 'alert')).not.toHaveClass('alert--empty');
  });

  it('AC-3.A8 When dismissible, Then one type=button dismiss button with a decorative x icon sits outside the body', async () => {
    const { root } = await renderAlert('dismissible');
    const buttons = root.shadowRoot?.querySelectorAll('button') ?? [];

    expect(buttons.length).toBe(1);
    const button = buttons[0] as HTMLButtonElement;
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('part', 'dismiss');
    expect(button).toHaveAttribute('aria-label', 'Dismiss');
    expect(part(root, 'body').contains(button)).toBe(false);
    const icon = button.querySelector('au-icon');
    expect(icon).toHaveAttribute('icon', 'x');
    expect((icon as HTMLElement & { decorative?: boolean }).decorative).toBe(true);
  });

  it('AC-3.A9 When dismiss-label has surrounding spaces, Then the button name is trimmed', async () => {
    const { root } = await renderAlert('dismissible dismiss-label="  Close error  "');
    expect(part(root, 'dismiss')).toHaveAttribute('aria-label', 'Close error');
  });

  it('AC-3.A9 When dismiss-label is whitespace only, Then the button name falls back to Dismiss', async () => {
    const { root } = await renderAlert('dismissible dismiss-label="   "');
    expect(part(root, 'dismiss')).toHaveAttribute('aria-label', 'Dismiss');
  });

  it('AC-3.A10 When dismissed is set from code, Then the host reflects dismissed and au-before-dismiss does not fire', async () => {
    const { root, waitForChanges } = await renderAlert('dismissible');
    let calls = 0;
    root.addEventListener('au-before-dismiss', () => (calls += 1));

    root.dismissed = true;
    await waitForChanges();

    expect(root).toHaveAttribute('dismissed');
    expect(calls).toBe(0);
  });

  it('AC-3.A17 When the dismiss button is clicked, Then one cancelable composed au-before-dismiss fires and the alert is dismissed', async () => {
    const { root, waitForChanges } = await renderAlert('dismissible');
    const events: CustomEvent[] = [];
    root.addEventListener('au-before-dismiss', (event) => events.push(event as CustomEvent));

    (part(root, 'dismiss') as HTMLButtonElement).click();
    await waitForChanges();

    expect(events.length).toBe(1);
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.cancelable).toBe(true);
    expect(root).toHaveAttribute('dismissed');
  });

  it('AC-3.A18 When a listener cancels au-before-dismiss, Then the alert is not dismissed', async () => {
    const { root, waitForChanges } = await renderAlert('dismissible');
    root.addEventListener('au-before-dismiss', (event) => event.preventDefault());

    (part(root, 'dismiss') as HTMLButtonElement).click();
    await waitForChanges();

    expect(root.hasAttribute('dismissed')).toBe(false);
  });
});
