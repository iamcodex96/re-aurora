import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type SelectHost = HTMLElement & { value: string };

/** Fails fast and clearly when the component is not registered, instead of waiting for a hydration that never comes. */
function expectRegistered(): void {
  expect(
    customElements.get('au-select'),
    'au-select must be a registered custom element',
  ).toBeDefined();
}

/** The spec fixture: `Choose…`, `Germany`, a disabled `France` and an `Other` group with `Italy`. */
const FIXTURE_OPTIONS = `
  <option value="">Choose…</option>
  <option value="de">Germany</option>
  <option value="fr" disabled>France</option>
  <optgroup label="Other"><option>Italy</option></optgroup>
`;

async function renderSelect(attributes = '', options = FIXTURE_OPTIONS) {
  expectRegistered();
  const result = await render(`<au-select label="Country" ${attributes}>${options}</au-select>`);
  await result.waitForChanges();
  return { ...result, root: result.root as SelectHost };
}

function nativeSelect(root: HTMLElement): HTMLSelectElement {
  const select = root.shadowRoot?.querySelector('select[part="control"]');
  expect(select, 'au-select must render its native select inside Shadow DOM').not.toBeNull();
  return select as HTMLSelectElement;
}

const part = (root: HTMLElement, name: string): Element | null | undefined =>
  root.shadowRoot?.querySelector(`[part="${name}"]`);

const lastFormValue = (root: HTMLElement) => getTestInternals(root).setFormValue.at(-1);
const lastValidity = (root: HTMLElement) => getTestInternals(root).setValidity.at(-1);

function dispatchTargetEvent(target: HTMLElement, type: string, init: EventInit = {}): void {
  // Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md).
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  target.dispatchEvent(new EventConstructor(type, init));
}

/**
 * Counts how often the options are read from the host. The reader takes the host's `children`,
 * and the component is a bundled lazy build, so its private methods cannot be spied on: the
 * observable read is the access to `children` on the host element.
 */
function countOptionReads(host: HTMLElement): () => number {
  let prototype: object | null = host;
  let descriptor: PropertyDescriptor | undefined;
  while (prototype && !descriptor) {
    descriptor = Object.getOwnPropertyDescriptor(prototype, 'children');
    prototype = Object.getPrototypeOf(prototype) as object | null;
  }
  const getChildren = descriptor?.get;
  expect(getChildren, 'host.children must be readable').toBeDefined();
  let reads = 0;
  Object.defineProperty(host, 'children', {
    configurable: true,
    get() {
      reads += 1;
      return getChildren?.call(host) as HTMLCollection;
    },
  });
  return () => reads;
}

/**
 * Lets the host's MutationObserver run without `waitForChanges()`, which itself walks the host's
 * `children` and would be counted by `countOptionReads`.
 */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 30));

/** Lets the host's MutationObserver run and Stencil re-render. */
async function flushObserver(waitForChanges: () => Promise<void>): Promise<void> {
  await new Promise<void>((resolve) => setTimeout(resolve, 20));
  await waitForChanges();
}

describe('Given au-select with the spec fixture', () => {
  it('AC-2.S1 When rendered, Then the native select has 3 top-level options and an Other group with Italy, France is disabled and the host has no slot', async () => {
    const { root } = await renderSelect();
    const select = nativeSelect(root);
    const children = Array.from(select.children);
    const topLevelOptions = children.filter((child) => child.localName === 'option');
    const groups = children.filter((child) => child.localName === 'optgroup');

    expect(topLevelOptions).toHaveLength(3);
    expect(topLevelOptions.map((option) => (option as HTMLOptionElement).value)).toEqual([
      '',
      'de',
      'fr',
    ]);
    expect(topLevelOptions.map((option) => option.textContent)).toEqual([
      'Choose…',
      'Germany',
      'France',
    ]);
    expect(topLevelOptions[2]).toHaveAttribute('disabled');
    expect(topLevelOptions[1]).not.toHaveAttribute('disabled');
    expect(groups).toHaveLength(1);
    expect(groups[0]).toHaveAttribute('label', 'Other');
    const grouped = Array.from(groups[0]?.children ?? []);
    expect(grouped).toHaveLength(1);
    expect((grouped[0] as HTMLOptionElement).value).toBe('Italy');
    expect(root.shadowRoot?.querySelector('slot')).toBeNull();
  });

  it('AC-2.S2 When label, hint and required are provided, Then the label targets the select, the hint describes it and the marker is aria-hidden', async () => {
    const { root } = await renderSelect('hint="Where do you live?" required');
    const select = nativeSelect(root);
    const label = part(root, 'label');
    const hint = part(root, 'hint');
    const marker = label?.querySelector('[aria-hidden="true"]');

    expect(select.id).toBeTruthy();
    expect(label).toHaveAttribute('for', select.id);
    expect(label).toHaveTextContent('Country');
    expect(select).toHaveAttribute('required');
    expect(hint?.id).toBeTruthy();
    expect(select.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(marker).toHaveTextContent('*');
    expect(select).not.toHaveAttribute('aria-invalid');
  });

  it('AC-2.S2 When an error is provided, Then aria-invalid is true and the error id describes the select', async () => {
    const { root } = await renderSelect('error="Pick a country."');
    const select = nativeSelect(root);
    const error = part(root, 'error');

    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(error?.id).toBeTruthy();
    expect(select.getAttribute('aria-describedby')).toContain(error?.id ?? 'missing');
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(error).toHaveTextContent('Pick a country.');
  });

  it('AC-2.S3 When there is no value and de is selected, Then the host value is de', async () => {
    const { root } = await renderSelect(
      '',
      `<option value="">Choose…</option><option value="de" selected>Germany</option><option value="fr">France</option>`,
    );

    expect(root.value).toBe('de');
  });

  it('AC-2.S3 When the value attribute matches no option, Then the host value is empty after render', async () => {
    const { root } = await renderSelect('value="it"');

    expect(root.value).toBe('');
  });

  it('AC-2.S3 When the value attribute matches an option, Then it wins over a selected option', async () => {
    const { root } = await renderSelect(
      'value="fr"',
      `<option value="de" selected>Germany</option><option value="fr">France</option>`,
    );

    expect(root.value).toBe('fr');
  });

  it('AC-2.S3 When the value property matches no option, Then the host value is empty after render', async () => {
    expectRegistered();
    const { root, waitForChanges } = await render(
      h(
        'au-select',
        { label: 'Country', value: 'it' },
        h('option', { value: '' }, 'Choose…'),
        h('option', { value: 'de' }, 'Germany'),
      ),
    );
    await waitForChanges();

    expect((root as SelectHost).value).toBe('');
  });

  it('AC-2.S3 When there is neither a value nor a selected option, Then the value is the first non-disabled option', async () => {
    const withPlaceholder = await renderSelect();
    expect(withPlaceholder.root.value).toBe('');

    const skippingDisabled = await renderSelect(
      '',
      `<option value="fr" disabled>France</option><option value="de">Germany</option>`,
    );
    expect(skippingDisabled.root.value).toBe('de');
  });

  it('AC-2.S4 When size is unsupported, Then the medium size class applies; supported sizes apply as given', async () => {
    const huge = await renderSelect('size="huge"');
    expect(huge.root.shadowRoot?.querySelector('.select--medium')).not.toBeNull();

    const small = await renderSelect('size="small"');
    expect(small.root.shadowRoot?.querySelector('.select--small')).not.toBeNull();
  });

  it('AC-2.S4 When disabled, Then the select is disabled; When autocomplete is set, Then it is forwarded', async () => {
    const { root } = await renderSelect('disabled autocomplete="country"');
    const select = nativeSelect(root);

    expect(select).toHaveAttribute('disabled');
    expect(select).toHaveAttribute('autocomplete', 'country');
  });

  it('AC-2.S4 When autocomplete is unset, Then it is omitted', async () => {
    const { root } = await renderSelect();

    expect(nativeSelect(root)).not.toHaveAttribute('autocomplete');
    expect(nativeSelect(root)).not.toHaveAttribute('disabled');
  });

  it('AC-2.S5 When the native change follows a value change to de, Then the host value is de and exactly one composed change fires from the host', async () => {
    const { root } = await renderSelect();
    const select = nativeSelect(root);
    const observed: Event[] = [];
    root.addEventListener('change', (event) => observed.push(event));

    select.value = 'de';
    dispatchTargetEvent(select, 'change', { bubbles: true });

    expect(root.value).toBe('de');
    expect(observed).toHaveLength(1);
    expect(observed[0]?.target).toBe(root);
    expect(observed[0]?.bubbles).toBe(true);
    expect(observed[0]?.composed).toBe(true);
  });

  it('AC-2.S5 When the native input event follows a value change, Then the host value updates without a host change', async () => {
    const { root } = await renderSelect();
    const select = nativeSelect(root);
    const changes: Event[] = [];
    root.addEventListener('change', (event) => changes.push(event));

    select.value = 'de';
    dispatchTargetEvent(select, 'input', { bubbles: true, composed: true });

    expect(root.value).toBe('de');
    expect(changes).toHaveLength(0);
  });

  it('AC-2.S5 When the value is set programmatically, Then no input or change event fires', async () => {
    const { root, waitForChanges } = await renderSelect();
    const observed: string[] = [];
    for (const type of ['input', 'change']) {
      root.addEventListener(type, () => observed.push(type));
    }

    root.value = 'de';
    await waitForChanges();

    expect(root.value).toBe('de');
    expect(observed).toEqual([]);
  });

  it('AC-2.S6 When an option is appended to the host, Then the shadow select reflects it after the observer runs', async () => {
    const { root, waitForChanges } = await renderSelect();
    const option = root.ownerDocument.createElement('option');
    option.setAttribute('value', 'es');
    option.textContent = 'Spain';

    root.append(option);
    await flushObserver(waitForChanges);

    const values = Array.from(nativeSelect(root).querySelectorAll('option')).map(
      (element) => element.value,
    );
    expect(values).toContain('es');
  });

  it('AC-2.S6 When an option text changes, Then the shadow select reflects it after the observer runs', async () => {
    const { root, waitForChanges } = await renderSelect();
    const germany = root.querySelector('option[value="de"]');

    if (germany) germany.textContent = 'Deutschland';
    await flushObserver(waitForChanges);

    const labels = Array.from(nativeSelect(root).querySelectorAll('option')).map(
      (element) => element.textContent,
    );
    expect(labels).toContain('Deutschland');
    expect(labels).not.toContain('Germany');
  });

  it('AC-2.S6 When an option attribute changes, Then the shadow select reflects it after the observer runs', async () => {
    const { root, waitForChanges } = await renderSelect();

    root.querySelector('option[value="fr"]')?.removeAttribute('disabled');
    await flushObserver(waitForChanges);

    const france = Array.from(nativeSelect(root).querySelectorAll('option')).find(
      (element) => element.value === 'fr',
    );
    expect(france).not.toHaveAttribute('disabled');
  });

  it('AC-2.S6 When an attribute of the host itself changes, Then the options are not read again', async () => {
    const { root } = await renderSelect();
    const optionReads = countOptionReads(root);

    root.setAttribute('hint', 'Changed hint');
    root.setAttribute('value', 'de');
    root.setAttribute('disabled', '');
    root.setAttribute('class', 'host-class');
    await settle();

    expect(optionReads()).toBe(0);

    const option = root.ownerDocument.createElement('option');
    option.setAttribute('value', 'es');
    root.append(option);
    await settle();

    expect(optionReads()).toBeGreaterThan(0);
  });

  it('AC-2.S6 When the host is disconnected, Then later option changes do not read the options again', async () => {
    const { root } = await renderSelect();
    const parent = root.parentElement;
    root.remove();
    await settle();
    const optionReads = countOptionReads(root);

    const option = root.ownerDocument.createElement('option');
    option.setAttribute('value', 'es');
    root.append(option);
    await settle();

    expect(optionReads()).toBe(0);
    parent?.append(root);
  });

  it('AC-2.S7 When name and value are set, Then the form value is the value; When disabled, Then it is null', async () => {
    const enabled = await renderSelect('name="country" value="de"');
    expect(lastFormValue(enabled.root)).toEqual(['de']);

    const disabled = await renderSelect('name="country" value="de" disabled');
    expect(lastFormValue(disabled.root)).toEqual([null]);
  });

  it('AC-2.S7 When invalid with an invalid-message, Then the recorded message is the fallback with customError', async () => {
    const { root } = await renderSelect('invalid invalid-message="Bitte wählen."');
    const [flags, message] = lastValidity(root) ?? [];

    expect(flags).toMatchObject({ customError: true });
    expect(message).toBe('Bitte wählen.');
  });

  it('AC-2.S8 When there is no label but an aria-label, Then the select has aria-label; When both are given, Then it is omitted', async () => {
    expectRegistered();
    const named = await render(
      `<au-select aria-label="Country"><option value="de">Germany</option></au-select>`,
    );
    await named.waitForChanges();
    expect(nativeSelect(named.root)).toHaveAttribute('aria-label', 'Country');
    expect(part(named.root, 'label')).toBeNull();

    const both = await renderSelect('aria-label="Other name"');
    expect(nativeSelect(both.root)).not.toHaveAttribute('aria-label');
  });
});
