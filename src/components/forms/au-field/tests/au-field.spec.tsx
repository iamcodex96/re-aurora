import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/** The field wires the consumer's elements; it has no state of its own to read except the marker. */

beforeEach(() => {
  // An Aurora control as a child logs its one warning per document; keep the output quiet.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  if (!customElements.get('x-plain-widget')) {
    customElements.define('x-plain-widget', class extends HTMLElement {});
  }
  if (!customElements.get('x-form-widget')) {
    customElements.define(
      'x-form-widget',
      class extends HTMLElement {
        static formAssociated = true;
      },
    );
  }
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function renderField(markup: string) {
  expect(
    customElements.get('au-field'),
    'au-field must be a registered custom element',
  ).toBeDefined();
  const result = await render(`<au-field>${markup}</au-field>`);
  await result.waitForChanges();
  return result.root as HTMLElement;
}

const one = <T extends Element = HTMLElement>(root: HTMLElement, selector: string): T => {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`missing ${selector}`);
  return found;
};

const part = (root: HTMLElement, name: string): HTMLElement | null | undefined =>
  root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);

/** Lets slotchange (queued in a microtask or task) and the mutation observers run. */
const settle = async (): Promise<void> => {
  await new Promise<void>((resolve) => setTimeout(resolve, 30));
};

describe('Given au-field around a native input with a label and a hint', () => {
  const markup = `
    <label slot="label">Email</label>
    <input type="email" required />
    <span slot="hint">Work address</span>`;

  it('AC-7.FD1 When rendered, Then the label targets the input and the hint describes it', async () => {
    const root = await renderField(markup);
    const input = one<HTMLInputElement>(root, 'input');
    const label = one(root, 'label');
    const hint = one(root, '[slot="hint"]');

    expect(input.id).toBeTruthy();
    expect(label.getAttribute('for')).toBe(input.id);
    expect(hint.id).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toBe(hint.id);
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('AC-7.FD1 When the control is required, Then the marker is rendered and hidden from assistive technology', async () => {
    const root = await renderField(markup);
    const marker = part(root, 'required');

    expect(marker).toBeTruthy();
    expect(marker).toHaveTextContent('*');
    expect(marker).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-7.FD1 When the control is not required, Then there is no marker; it follows the attribute and aria-required', async () => {
    const root = await renderField('<label slot="label">Name</label><input type="text" />');
    expect(part(root, 'required')).toBeFalsy();

    one(root, 'input').setAttribute('required', '');
    await settle();
    expect(part(root, 'required')).toBeTruthy();

    one(root, 'input').removeAttribute('required');
    one(root, 'input').setAttribute('aria-required', 'true');
    await settle();
    expect(part(root, 'required')).toBeTruthy();

    one(root, 'input').setAttribute('aria-required', 'false');
    await settle();
    expect(part(root, 'required')).toBeFalsy();
  });

  it('AC-7.FD1 When rendered, Then the error slot sits in a polite live region and the slots keep their order', async () => {
    const root = await renderField(markup);
    const error = part(root, 'error');

    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(error?.querySelector('slot[name="error"]')).not.toBeNull();
    expect(part(root, 'label')?.querySelector('slot[name="label"]')).not.toBeNull();
    expect(part(root, 'hint')?.querySelector('slot[name="hint"]')).not.toBeNull();
    expect(part(root, 'control')?.querySelector('slot:not([name])')).not.toBeNull();
    expect(part(root, 'base')).toBeTruthy();
  });
});

describe('Given au-field with consumer ids and a consumer description', () => {
  const markup = `
    <label slot="label" id="l">Email</label>
    <input id="e" type="email" aria-describedby="extra" />
    <span slot="hint" id="h">Work address</span>`;

  it('AC-7.FD2 When rendered, Then no consumer id changes and aria-describedby keeps the consumer token first', async () => {
    const root = await renderField(markup);

    expect(one(root, 'input').id).toBe('e');
    expect(one(root, 'label').id).toBe('l');
    expect(one(root, '[slot="hint"]').id).toBe('h');
    expect(one(root, 'label').getAttribute('for')).toBe('e');
    expect(one(root, 'input').getAttribute('aria-describedby')).toBe('extra h');
  });

  it('AC-7.FD2 When an error is appended, Then it is described after the hint and the control is invalid; blank text clears the invalid state', async () => {
    const root = await renderField(markup);
    const input = one(root, 'input');
    const error = document.createElement('span');
    error.setAttribute('slot', 'error');
    error.textContent = 'Invalid email';

    root.append(error);
    await settle();

    expect(error.id).toBeTruthy();
    expect(input.getAttribute('aria-describedby')).toBe(`extra h ${error.id}`);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(part(root, 'error')).toHaveAttribute('aria-live', 'polite');

    error.textContent = '   ';
    await settle();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(input.getAttribute('aria-describedby')).toBe('extra h');

    error.textContent = 'Try again';
    await settle();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(`extra h ${error.id}`);
  });

  it('AC-7.FD2 When the error text changes, Then the description does not grow', async () => {
    const root = await renderField(`${markup}<span slot="error">First</span>`);
    const input = one(root, 'input');
    const error = one(root, '[slot="error"]');
    const before = input.getAttribute('aria-describedby');

    error.textContent = 'Second';
    await settle();
    error.textContent = 'Third';
    await settle();

    expect(before).toBe(`extra h ${error.id}`);
    expect(input.getAttribute('aria-describedby')).toBe(before);
  });

  it('AC-7.FD2 When a hint is added later, Then the description lists it after the consumer token', async () => {
    const root = await renderField(
      '<label slot="label">Email</label><input type="email" aria-describedby="extra" />',
    );
    expect(one(root, 'input').getAttribute('aria-describedby')).toBe('extra');
    const hint = document.createElement('span');
    hint.setAttribute('slot', 'hint');
    hint.textContent = 'Work address';

    root.append(hint);
    await settle();

    expect(one(root, 'input').getAttribute('aria-describedby')).toBe(`extra ${hint.id}`);
  });
});

describe('Given au-field around a control that cannot be the target of a for attribute', () => {
  it('AC-7.FD3 When the control is a plain custom element, Then aria-labelledby names it and the label gets an id but no for', async () => {
    const root = await renderField(
      '<span slot="label">Widget</span><x-plain-widget></x-plain-widget>',
    );
    const label = one(root, '[slot="label"]');
    const widget = one(root, 'x-plain-widget');

    expect(label.id).toBeTruthy();
    expect(widget.getAttribute('aria-labelledby')).toBe(label.id);
    expect(label.hasAttribute('for')).toBe(false);
  });

  it('AC-7.FD3 When a native input has a label that is not a label element, Then aria-labelledby is used', async () => {
    const root = await renderField('<span slot="label">Name</span><input type="text" />');
    const label = one(root, '[slot="label"]');

    expect(one(root, 'input').getAttribute('aria-labelledby')).toBe(label.id);
    expect(label.hasAttribute('for')).toBe(false);
  });

  it('AC-7.FD3 When the control is a form-associated custom element with a label element, Then for targets it', async () => {
    const root = await renderField(
      '<label slot="label">Widget</label><x-form-widget></x-form-widget>',
    );
    const widget = one(root, 'x-form-widget');

    expect(widget.id).toBeTruthy();
    expect(one(root, 'label').getAttribute('for')).toBe(widget.id);
    expect(widget.hasAttribute('aria-labelledby')).toBe(false);
  });

  it('AC-7.FD3 When the control already has aria-labelledby, Then the consumer value is kept', async () => {
    const root = await renderField(
      '<span slot="label">Widget</span><x-plain-widget aria-labelledby="mine"></x-plain-widget>',
    );

    expect(one(root, 'x-plain-widget').getAttribute('aria-labelledby')).toBe('mine');
  });

  it('AC-7.FD3 When a label element already has for, Then it is not changed', async () => {
    const root = await renderField(
      '<label slot="label" for="elsewhere">Name</label><input type="text" />',
    );

    expect(one(root, 'label').getAttribute('for')).toBe('elsewhere');
  });
});

describe('Given au-field around an Aurora form control', () => {
  it('AC-7.FD4 When the control is an au-input, Then nothing is written on it, the label or the field', async () => {
    const root = await renderField(
      '<label slot="label">Email</label><au-input label="Email"></au-input><span slot="hint">Hint</span><span slot="error">Bad</span>',
    );
    const control = one(root, 'au-input');

    // `au-input` adds its own `class`, `size` and `type` when it hydrates; the field adds none of these.
    for (const name of ['id', 'aria-describedby', 'aria-invalid', 'aria-labelledby']) {
      expect(control.hasAttribute(name), name).toBe(false);
    }
    expect(one(root, 'label').hasAttribute('for')).toBe(false);
    expect(one(root, 'label').id).toBe('');
    expect(one(root, '[slot="hint"]').id).toBe('');
    expect(part(root, 'required')).toBeFalsy();
  });

  it('AC-7.FD4 When there are two controls, Then the first is wired and the second is left alone', async () => {
    const root = await renderField(
      '<label slot="label">Name</label><input id="first" type="text" /><input id="second" type="text" /><span slot="hint">Hint</span>',
    );
    const [first, second] = Array.from(root.querySelectorAll('input'));

    expect(one(root, 'label').getAttribute('for')).toBe('first');
    expect(first?.hasAttribute('aria-describedby')).toBe(true);
    expect(second?.hasAttribute('aria-describedby')).toBe(false);
  });
});
