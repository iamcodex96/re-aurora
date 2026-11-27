import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type SliderHost = HTMLElement & {
  value: number;
  min: number;
  max: number;
  step: number | 'any';
  formatter: ((value: number) => string) | undefined;
  marks: unknown[];
  disabled: boolean;
  formResetCallback: () => void;
  formStateRestoreCallback: (state: string | null, mode: 'restore' | 'autocomplete') => void;
};

/** Registered-element guard, so a missing element fails here instead of waiting in `render()`. */
function expectRegistered(): void {
  expect(
    customElements.get('au-slider'),
    'au-slider must be a registered custom element',
  ).toBeDefined();
}

async function renderSlider(props: Record<string, unknown> = {}) {
  expectRegistered();
  const result = await render(h('au-slider', props));
  await result.waitForChanges();
  return { ...result, root: result.root as SliderHost };
}

async function renderMarkup(markup: string) {
  expectRegistered();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as SliderHost };
}

const part = (root: HTMLElement, name: string): HTMLElement | null | undefined =>
  root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);

const control = (root: HTMLElement): HTMLInputElement => {
  const input = part(root, 'control');
  if (!(input instanceof HTMLInputElement)) throw new Error('missing [part=control] input');
  return input;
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

describe('Given au-slider with a label', () => {
  it('AC-7.SL1 When rendered, Then the label targets the range input, which has min 0, max 100, step 1 and value 50, and there is no readout', async () => {
    const { root } = await renderSlider({ label: 'Volume' });
    const label = part(root, 'label');
    const input = control(root);

    expect(label?.tagName).toBe('LABEL');
    expect(label).toHaveTextContent('Volume');
    expect(input.id).toBeTruthy();
    expect(label?.getAttribute('for')).toBe(input.id);
    expect(input.type).toBe('range');
    expect(input.getAttribute('min')).toBe('0');
    expect(input.getAttribute('max')).toBe('100');
    expect(input.getAttribute('step')).toBe('1');
    expect(input.value).toBe('50');
    expect(root.value).toBe(50);
    expect(part(root, 'value')).toBeFalsy();
  });

  it('AC-7.SL1 When there is no label, Then aria-label names the input', async () => {
    const { root } = await renderSlider({ 'aria-label': 'Opacity' });

    expect(part(root, 'label')).toBeFalsy();
    expect(control(root)).toHaveAttribute('aria-label', 'Opacity');
  });
});

describe('Given au-slider value sanitizing', () => {
  it('AC-7.SL2 When value is 7 and step is 5, Then the host value is 5', async () => {
    const { root } = await renderMarkup('<au-slider value="7" step="5"></au-slider>');

    expect(root.value).toBe(5);
    expect(control(root).value).toBe('5');
    expect(control(root).getAttribute('step')).toBe('5');
  });

  it('AC-7.SL2 When max is set below the value, Then the value follows it silently', async () => {
    const { root, waitForChanges } = await renderMarkup('<au-slider value="7"></au-slider>');
    const events: string[] = [];
    root.addEventListener('input', () => events.push('input'));
    root.addEventListener('change', () => events.push('change'));

    root.max = 4;
    await waitForChanges();

    expect(root.value).toBe(4);
    expect(control(root).value).toBe('4');
    expect(events).toEqual([]);
  });

  it('AC-7.SL2 When max is set below the value of a stepped slider, Then the value is the largest step value not above max (SLU1 rule)', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-slider value="7" step="5"></au-slider>',
    );

    root.max = 4;
    await waitForChanges();

    expect(root.value).toBe(0);
  });

  it('AC-7.SL2 When step is any and value is 0.33, Then the value stays 0.33', async () => {
    const { root } = await renderMarkup('<au-slider step="any" value="0.33"></au-slider>');

    expect(root.value).toBe(0.33);
    expect(control(root).getAttribute('step')).toBe('any');
  });

  it('AC-7.SL2 When min, max and value arrive as attributes, Then they are read as numbers', async () => {
    const { root } = await renderMarkup('<au-slider min="10" max="20" value="30"></au-slider>');

    expect(root.value).toBe(20);
    expect(control(root).getAttribute('min')).toBe('10');
    expect(control(root).getAttribute('max')).toBe('20');
  });
});

describe('Given au-slider events', () => {
  it('AC-7.SL3 When the inner input reports 60, Then the host value is already 60 for a host listener and the native input is not re-dispatched', async () => {
    const { root } = await renderSlider({});
    const input = control(root);
    const seen: Array<{ value: number; composed: boolean }> = [];
    // Retargeting to the host is browser behavior (e2e SL8); here the listener sees the composed event.
    root.addEventListener('input', (event) =>
      seen.push({ value: root.value, composed: event.composed }),
    );

    input.value = '60';
    dispatch(input, 'input', { bubbles: true, composed: true });

    expect(seen).toEqual([{ value: 60, composed: true }]);
    expect(root.value).toBe(60);
  });

  it('AC-7.SL3 When the inner input fires its non-composed change, Then exactly one composed host change fires with the host as target', async () => {
    const { root } = await renderSlider({});
    const input = control(root);
    const changes: Event[] = [];
    root.addEventListener('change', (event) => changes.push(event));

    input.value = '70';
    dispatch(input, 'input', { bubbles: true, composed: true });
    dispatch(input, 'change', { bubbles: true });

    expect(changes).toHaveLength(1);
    expect(changes[0]?.target).toBe(root);
    expect(changes[0]?.bubbles).toBe(true);
    expect(changes[0]?.composed).toBe(true);
    expect(root.value).toBe(70);
  });

  it('AC-7.SL3 When value is set from code, Then no input or change event fires', async () => {
    const { root, waitForChanges } = await renderSlider({});
    const events: string[] = [];
    root.addEventListener('input', () => events.push('input'));
    root.addEventListener('change', () => events.push('change'));

    root.value = 20;
    await waitForChanges();

    expect(events).toEqual([]);
    expect(control(root).value).toBe('20');
  });

  it('AC-7.SL3 When the native input reports a value off the step, Then the host value is sanitized', async () => {
    const { root } = await renderSlider({ step: 5 });
    const input = control(root);

    input.value = '62';
    dispatch(input, 'input', { bubbles: true, composed: true });

    expect(root.value).toBe(60);
  });
});

describe('Given au-slider value text and readout', () => {
  it('AC-7.SL4 When show-value is set and value is 25, Then the aria-hidden readout reads 25 and the input has no aria-valuetext', async () => {
    const { root } = await renderMarkup('<au-slider show-value value="25"></au-slider>');
    const readout = part(root, 'value');

    expect(readout).toHaveAttribute('aria-hidden', 'true');
    expect(readout).toHaveTextContent('25');
    expect(control(root)).not.toHaveAttribute('aria-valuetext');
  });

  it('AC-7.SL4 When a formatter returns the value with a unit, Then the readout and aria-valuetext read 25 %', async () => {
    const { root, waitForChanges } = await renderMarkup(
      '<au-slider show-value value="25"></au-slider>',
    );

    root.formatter = (value) => `${value} %`;
    await waitForChanges();

    expect(part(root, 'value')).toHaveTextContent('25 %');
    expect(control(root)).toHaveAttribute('aria-valuetext', '25 %');
  });

  it('AC-7.SL4 When a formatter returns blanks, Then there is no aria-valuetext', async () => {
    const { root } = await renderSlider({ showValue: true, value: 25, formatter: () => '  ' });

    expect(control(root)).not.toHaveAttribute('aria-valuetext');
    expect(part(root, 'value')?.textContent?.trim()).toBe('');
  });

  it('AC-7.SL4 When a formatter throws, Then the default text is shown and aria-valuetext is absent', async () => {
    const { root } = await renderSlider({
      showValue: true,
      value: 25,
      formatter: () => {
        throw new Error('boom');
      },
    });

    expect(part(root, 'value')).toHaveTextContent('25');
    expect(control(root)).not.toHaveAttribute('aria-valuetext');
  });

  it('AC-7.SL4 When the step has decimals, Then the default readout shows that many fraction digits at most', async () => {
    const { root } = await renderSlider({ showValue: true, step: 0.5, value: 2.5 });

    expect(part(root, 'value')).toHaveTextContent('2.5');
  });
});

describe('Given au-slider marks', () => {
  it('AC-7.SL5 When marks hold numbers, a labelled object and an out-of-range value, Then three decorative marks are rendered with their percentage', async () => {
    const { root } = await renderSlider({ marks: [0, 50, { value: 100, label: 'Max' }, 200] });
    const marks = part(root, 'marks');
    const items = Array.from(root.shadowRoot?.querySelectorAll<HTMLElement>('[part="mark"]') ?? []);

    expect(marks).toHaveAttribute('aria-hidden', 'true');
    expect(items).toHaveLength(3);
    expect(
      items.map((item) => item.style.getPropertyValue('--_aurora-slider-mark-position')),
    ).toEqual(['0%', '50%', '100%']);
    const labels = root.shadowRoot?.querySelectorAll('[part="mark-label"]') ?? [];
    expect(labels).toHaveLength(1);
    expect(labels[0]).toHaveTextContent('Max');
    expect(items[2]?.contains(labels[0] ?? null)).toBe(true);
  });

  it('AC-7.SL5 When there are no marks, Then no marks wrapper is rendered', async () => {
    const { root } = await renderSlider({});

    expect(part(root, 'marks')).toBeFalsy();
  });
});

describe('Given au-slider form association', () => {
  it('AC-7.SL6 When name is vol and value is 30, Then the last form value is the string 30', async () => {
    const { root } = await renderMarkup('<au-slider name="vol" value="30"></au-slider>');

    expect(lastFormValue(root)).toEqual(['30']);
  });

  it('AC-7.SL6 When disabled, Then the form value is null and the input is disabled', async () => {
    const { root } = await renderMarkup('<au-slider name="vol" value="30" disabled></au-slider>');

    expect(lastFormValue(root)).toEqual([null]);
    expect(control(root).disabled).toBe(true);
  });

  it('AC-7.SL6 When invalid with an invalid-message, Then setValidity records a custom error with that message and nothing is rendered', async () => {
    const { root } = await renderMarkup(
      '<au-slider invalid invalid-message="Zu laut."></au-slider>',
    );

    const [flags, message] = lastValidity(root) ?? [];
    expect((flags as { customError?: boolean }).customError).toBe(true);
    expect(message).toBe('Zu laut.');
    expect(root.shadowRoot?.textContent).not.toContain('Zu laut.');
    expect(control(root)).toHaveAttribute('aria-invalid', 'true');
  });

  it('AC-7.SL6 When valid, Then validity is cleared', async () => {
    const { root } = await renderMarkup('<au-slider name="vol" value="30"></au-slider>');

    expect(lastValidity(root)).toEqual([{}]);
  });

  it('AC-7.SL6 When the form resets, Then the value returns to default-value, else to the initial value, and nothing fires', async () => {
    const withDefault = await renderMarkup('<au-slider default-value="40" value="10"></au-slider>');
    const initial = await renderMarkup('<au-slider value="10"></au-slider>');
    const events: string[] = [];
    for (const { root } of [withDefault, initial]) {
      root.addEventListener('input', () => events.push('input'));
      root.addEventListener('change', () => events.push('change'));
      root.value = 90;
      root.formResetCallback();
    }
    await withDefault.waitForChanges();

    expect(withDefault.root.value).toBe(40);
    expect(initial.root.value).toBe(10);
    expect(events).toEqual([]);
  });

  it('AC-7.SL6 When the browser restores state, Then the value is the restored number and a bad state is ignored', async () => {
    const { root, waitForChanges } = await renderMarkup('<au-slider value="10"></au-slider>');

    root.formStateRestoreCallback('65', 'restore');
    await waitForChanges();
    expect(root.value).toBe(65);

    root.formStateRestoreCallback('abc', 'restore');
    root.formStateRestoreCallback(null, 'restore');
    await waitForChanges();
    expect(root.value).toBe(65);
  });
});

describe('Given au-slider orientation and descriptions', () => {
  it('AC-7.SL7 When orientation is vertical, Then the vertical class applies to the control', async () => {
    const { root } = await renderSlider({ orientation: 'vertical' });

    expect(control(root)).toHaveClass('slider__control--vertical');
    expect(control(root)).not.toHaveClass('slider__control--horizontal');
  });

  it('AC-7.SL7 When orientation is sideways, Then the horizontal class applies', async () => {
    const { root } = await renderSlider({ orientation: 'sideways' });

    expect(control(root)).toHaveClass('slider__control--horizontal');
    expect(control(root)).not.toHaveClass('slider__control--vertical');
  });

  it('AC-7.SL7 When hint and error are set, Then the input is described by both and is invalid', async () => {
    const { root } = await renderSlider({ hint: 'Keep it low.', error: 'Too loud.' });
    const input = control(root);
    const hint = part(root, 'hint');
    const error = part(root, 'error');

    expect(hint).toHaveTextContent('Keep it low.');
    expect(error).toHaveTextContent('Too loud.');
    const described = (input.getAttribute('aria-describedby') ?? '').split(' ');
    expect(described).toContain(hint?.id ?? 'missing');
    expect(described).toContain(error?.id ?? 'missing');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });
});
