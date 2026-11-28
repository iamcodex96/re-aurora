import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type NumberInputHost = HTMLElement & {
  value: string;
  min: number | string | undefined;
  max: number | string | undefined;
  step: number | string | undefined;
  disabled: boolean;
  readOnly: boolean;
  formResetCallback: () => void;
  formStateRestoreCallback: (state: string | null, mode: 'restore' | 'autocomplete') => void;
};

/** Registered-element guard, so a missing element fails here instead of waiting in `render()`. */
function expectRegistered(): void {
  expect(
    customElements.get('au-number-input'),
    'au-number-input must be a registered custom element',
  ).toBeDefined();
}

async function renderNumberInput(props: Record<string, unknown> = {}) {
  expectRegistered();
  const result = await render(h('au-number-input', props));
  await result.waitForChanges();
  return { ...result, root: result.root as NumberInputHost };
}

async function renderMarkup(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as NumberInputHost };
}

const part = (root: HTMLElement, name: string): HTMLElement | null | undefined =>
  root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);

const control = (root: HTMLElement): HTMLInputElement => {
  const input = part(root, 'control');
  if (!(input instanceof HTMLInputElement)) throw new Error('missing [part=control] input');
  return input;
};

const button = (root: HTMLElement, name: 'decrement' | 'increment'): HTMLButtonElement => {
  const element = part(root, name);
  if (!(element instanceof HTMLButtonElement)) throw new Error(`missing [part=${name}] button`);
  return element;
};

/** Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md). */
function dispatch(target: HTMLElement, type: string, init: EventInit): void {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (type: string, init?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

const lastFormValue = (root: HTMLElement) => getTestInternals(root).setFormValue.at(-1);
const lastValidity = (root: HTMLElement) => getTestInternals(root).setValidity.at(-1);

function recordHostEvents(root: HTMLElement): Array<{ type: string; composed: boolean }> {
  const seen: Array<{ type: string; composed: boolean }> = [];
  for (const type of ['input', 'change']) {
    root.addEventListener(type, (event) => seen.push({ type, composed: event.composed }));
  }
  return seen;
}

describe('Given au-number-input with a label and a limit', () => {
  it('AC-7.NI1 When rendered at its max, Then the input is a decimal number field named by the label and the increment button is disabled', async () => {
    const { root } = await renderMarkup(
      '<au-number-input label="Quantity" min="0" max="5" value="5"></au-number-input>',
    );
    const input = control(root);
    const label = part(root, 'label');

    expect(input.type).toBe('number');
    expect(input.getAttribute('inputmode')).toBe('decimal');
    expect(label?.tagName).toBe('LABEL');
    expect(label).toHaveTextContent('Quantity');
    expect(input.id).toBeTruthy();
    expect(label?.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('min')).toBe('0');
    expect(input.getAttribute('max')).toBe('5');
    expect(input.value).toBe('5');

    for (const name of ['decrement', 'increment'] as const) {
      expect(button(root, name).type).toBe('button');
      expect(button(root, name)).toHaveAttribute('tabindex', '-1');
    }
    expect(button(root, 'decrement')).toHaveAttribute('aria-label', 'Decrease');
    expect(button(root, 'increment')).toHaveAttribute('aria-label', 'Increase');
    expect(button(root, 'increment').disabled).toBe(true);
    expect(button(root, 'decrement').disabled).toBe(false);
  });

  it('AC-7.NI1 When the stepper labels are set, Then they name the buttons', async () => {
    const { root } = await renderMarkup(
      '<au-number-input increment-label="Plus" decrement-label="Minus"></au-number-input>',
    );

    expect(button(root, 'increment')).toHaveAttribute('aria-label', 'Plus');
    expect(button(root, 'decrement')).toHaveAttribute('aria-label', 'Minus');
  });

  it('AC-7.NI1 When a stepper label is blank, Then the default label names the button', async () => {
    const { root } = await renderNumberInput({ incrementLabel: '   ', decrementLabel: '' });

    expect(button(root, 'increment')).toHaveAttribute('aria-label', 'Increase');
    expect(button(root, 'decrement')).toHaveAttribute('aria-label', 'Decrease');
  });

  it('AC-7.NI1 When there is no label, Then aria-label names the input; the buttons hold decorative icons', async () => {
    const { root } = await renderNumberInput({ 'aria-label': 'Count' });

    expect(part(root, 'label')).toBeFalsy();
    expect(control(root)).toHaveAttribute('aria-label', 'Count');
    for (const name of ['decrement', 'increment'] as const) {
      const icon = button(root, name).querySelector('au-icon');
      expect(icon, name).not.toBeNull();
      expect((icon as HTMLElement & { decorative?: boolean }).decorative).toBe(true);
    }
  });

  it('AC-7.NI1 When size is unsupported, Then the medium class applies', async () => {
    const { root } = await renderNumberInput({ size: 'huge' });

    expect(root.shadowRoot?.querySelector('.number-input--medium')).not.toBeNull();
  });
});

describe('Given au-number-input stepping', () => {
  it('AC-7.NI2 When increment is clicked at value 2, Then value is 3 and one input then one change fire from the host, both composed', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input value="2"></au-number-input>',
    );
    const seen = recordHostEvents(root);

    button(root, 'increment').click();
    await waitForChanges();

    expect(root.value).toBe('3');
    expect(control(root).value).toBe('3');
    expect(seen).toEqual([
      { type: 'input', composed: true },
      { type: 'change', composed: true },
    ]);
  });

  it('AC-7.NI2 When the host input listener runs, Then value is already updated', async () => {
    const { root } = await renderMarkup('<au-number-input value="2"></au-number-input>');
    const values: string[] = [];
    root.addEventListener('input', () => values.push(root.value));

    button(root, 'decrement').click();

    expect(values).toEqual(['1']);
  });

  it('AC-7.NI2 When the field is empty, Then increment starts from min, or from 0', async () => {
    const withMin = await renderMarkup('<au-number-input min="3"></au-number-input>');
    const plain = await renderMarkup('<au-number-input></au-number-input>');

    button(withMin.root, 'increment').click();
    button(plain.root, 'increment').click();

    expect(withMin.root.value).toBe('3');
    expect(plain.root.value).toBe('1');
  });

  it('AC-7.NI2 When step is 0.2, Then the steps show no float drift', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input value="0.2" step="0.2"></au-number-input>',
    );

    button(root, 'increment').click();
    await waitForChanges();

    expect(root.value).toBe('0.4');
  });

  it('AC-7.NI2 When value is 0 and min is 0, Then decrement is disabled and a click on it records nothing', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input value="0" min="0"></au-number-input>',
    );
    const seen = recordHostEvents(root);
    const decrement = button(root, 'decrement');

    expect(decrement.disabled).toBe(true);
    decrement.click();
    await waitForChanges();

    expect(root.value).toBe('0');
    expect(seen).toEqual([]);
  });

  it('AC-7.NI2 When the value changes from code, Then the limit buttons follow and nothing fires', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input value="0" min="0" max="5"></au-number-input>',
    );
    const seen = recordHostEvents(root);

    root.value = '5';
    await waitForChanges();

    expect(button(root, 'increment').disabled).toBe(true);
    expect(button(root, 'decrement').disabled).toBe(false);
    expect(control(root).value).toBe('5');
    expect(seen).toEqual([]);
  });

  it('AC-7.NI2 When the button is pressed with the pointer, Then pointerdown is canceled so focus stays', async () => {
    const { root } = await renderNumberInput({ value: '1' });
    const EventConstructor = root.ownerDocument.createEvent('Event').constructor as {
      new (type: string, init?: EventInit): Event;
    };
    const pointer = new EventConstructor('pointerdown', { bubbles: true, cancelable: true });

    button(root, 'increment').dispatchEvent(pointer);

    expect(pointer.defaultPrevented).toBe(true);
  });
});

describe('Given au-number-input states and form association', () => {
  it('AC-7.NI3 When disabled, Then both buttons and the input are disabled', async () => {
    const { root } = await renderMarkup('<au-number-input value="3" disabled></au-number-input>');

    expect(button(root, 'decrement').disabled).toBe(true);
    expect(button(root, 'increment').disabled).toBe(true);
    expect(control(root).disabled).toBe(true);
  });

  it('AC-7.NI3 When read-only, Then both buttons are disabled and the input is read-only', async () => {
    const { root } = await renderMarkup('<au-number-input value="3" readonly></au-number-input>');

    expect(button(root, 'decrement').disabled).toBe(true);
    expect(button(root, 'increment').disabled).toBe(true);
    expect(control(root).readOnly).toBe(true);
  });

  it('AC-7.NI3 When disabled, Then a click on a stepper records nothing', async () => {
    const { root } = await renderMarkup('<au-number-input value="3" disabled></au-number-input>');
    const seen = recordHostEvents(root);

    button(root, 'increment').click();

    expect(root.value).toBe('3');
    expect(seen).toEqual([]);
  });

  it('AC-7.NI3 When name is qty and value is 3, Then the last form value is the string 3', async () => {
    const { root } = await renderMarkup('<au-number-input name="qty" value="3"></au-number-input>');

    expect(lastFormValue(root)).toEqual(['3']);
  });

  it('AC-7.NI3 When a stepper changes the value, Then the form value follows', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input name="qty" value="3"></au-number-input>',
    );

    button(root, 'increment').click();
    await waitForChanges();

    expect(lastFormValue(root)).toEqual(['4']);
  });

  it('AC-7.NI3 When disabled, Then the form value is null', async () => {
    const { root } = await renderMarkup(
      '<au-number-input name="qty" value="3" disabled></au-number-input>',
    );

    expect(lastFormValue(root)).toEqual([null]);
  });

  it('AC-7.NI3 When the inner input fires a native change, Then exactly one composed host change fires', async () => {
    const { root } = await renderNumberInput({ value: '1' });
    const input = control(root);
    const changes: Event[] = [];
    root.addEventListener('change', (event) => changes.push(event));

    dispatch(input, 'change', { bubbles: true });

    expect(changes).toHaveLength(1);
    expect(changes[0]?.target).toBe(root);
    expect(changes[0]?.composed).toBe(true);
  });

  it('AC-7.NI3 When the inner input reports typed text, Then value follows and the native input is not re-dispatched', async () => {
    const { root } = await renderNumberInput({});
    const input = control(root);
    const seen: Array<{ value: string; composed: boolean }> = [];
    root.addEventListener('input', (event) =>
      seen.push({ value: root.value, composed: event.composed }),
    );

    input.value = '12';
    dispatch(input, 'input', { bubbles: true, composed: true });

    expect(seen).toEqual([{ value: '12', composed: true }]);
  });

  it('AC-7.NI3 When the form resets, Then value returns to the initial value (default-value when no value was given), and nothing fires', async () => {
    const withDefault = await renderMarkup('<au-number-input default-value="4"></au-number-input>');
    const initial = await renderMarkup('<au-number-input value="10"></au-number-input>');
    const events: string[] = [];
    for (const { root } of [withDefault, initial]) {
      root.addEventListener('input', () => events.push('input'));
      root.addEventListener('change', () => events.push('change'));
      root.value = '90';
      root.formResetCallback();
    }
    await withDefault.waitForChanges();

    expect(withDefault.root.value).toBe('4');
    expect(initial.root.value).toBe('10');
    expect(events).toEqual([]);
  });

  it('AC-7.NI3 When the browser restores state, Then value is the restored text', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-number-input value="1"></au-number-input>',
    );

    root.formStateRestoreCallback('8', 'restore');
    await waitForChanges();

    expect(root.value).toBe('8');
  });

  it('AC-7.NI3 When invalid with an invalid-message, Then setValidity records a custom error and aria-invalid is set', async () => {
    const { root } = await renderMarkup(
      '<au-number-input invalid invalid-message="Zahl fehlt."></au-number-input>',
    );

    const [flags, message] = lastValidity(root) ?? [];
    expect((flags as { customError?: boolean }).customError).toBe(true);
    expect(message).toBe('Zahl fehlt.');
    expect(control(root)).toHaveAttribute('aria-invalid', 'true');
  });

  it('AC-7.NI3 When hint and error are set, Then the input is described by both', async () => {
    const { root } = await renderNumberInput({ hint: 'Up to five.', error: 'Too many.' });
    const hint = part(root, 'hint');
    const error = part(root, 'error');

    const described = (control(root).getAttribute('aria-describedby') ?? '').split(' ');
    expect(described).toContain(hint?.id ?? 'missing');
    expect(described).toContain(error?.id ?? 'missing');
  });
});
