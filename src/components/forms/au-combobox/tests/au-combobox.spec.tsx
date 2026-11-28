import { afterEach, beforeEach, describe, expect, h, it, render, vi } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';
import { recordAnnouncements } from '../../../../../tests/helpers/live-announcer';
import { installPopoverStub, type PopoverStub } from '../../../../../tests/helpers/popover-stub';
import { disposeAnnouncer } from '../../../../shared/live-announcer';
import { ANNOUNCE_GAP, ANNOUNCE_SETTLE } from '../../../../shared/live-announcer/announce-timing';

interface Option {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
}

type ComboboxHost = HTMLElement & {
  value: string;
  query: string;
  open: boolean;
  options: Option[];
  loading: boolean;
  disabled: boolean;
  readonly: boolean;
  required: boolean;
  filter: string;
  formResetCallback: () => void;
  formStateRestoreCallback: (state: string | null, mode: 'restore' | 'autocomplete') => void;
};

/** Fixture F5 (spec phase5-step7, section 5.7): France is disabled. */
const F5: Option[] = [
  { value: 'de', label: 'Germany' },
  { value: 'fr', label: 'France', disabled: true },
  { value: 'fi', label: 'Finland' },
  { value: 'ie', label: 'Éire' },
];

let stub: PopoverStub;

beforeEach(() => {
  // The platform detection is cached per document, so the whole file runs with the API present.
  stub = installPopoverStub();
});

afterEach(() => {
  stub.restore();
  vi.useRealTimers();
  vi.restoreAllMocks();
  disposeAnnouncer(document);
  for (const combobox of Array.from(document.querySelectorAll('au-combobox'))) combobox.remove();
});

/** Fails fast and clearly when the element is not registered. */
function expectRegistered(): void {
  expect(
    customElements.get('au-combobox'),
    'au-combobox must be a registered custom element',
  ).toBeDefined();
}

async function renderCombobox(props: Record<string, unknown> = {}) {
  expectRegistered();
  const result = await render(h('au-combobox', { label: 'Country', options: F5, ...props }));
  await result.waitForChanges();
  return { ...result, root: result.root as ComboboxHost };
}

const part = (root: HTMLElement, name: string): HTMLElement => {
  const element = root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
  if (!element) throw new Error(`missing [part=${name}]`);
  return element;
};
const maybePart = (root: HTMLElement, name: string): HTMLElement | null =>
  root.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`) ?? null;
const input = (root: HTMLElement): HTMLInputElement => part(root, 'input') as HTMLInputElement;
const optionEls = (root: HTMLElement): HTMLElement[] =>
  Array.from(root.shadowRoot?.querySelectorAll<HTMLElement>('[part~="option"]') ?? []);
const optionLabels = (root: HTMLElement): string[] =>
  optionEls(root).map((option) => option.querySelector('[part="option-label"]')?.textContent ?? '');
const optionByLabel = (root: HTMLElement, label: string): HTMLElement => {
  const found = optionEls(root).find(
    (option) => option.querySelector('[part="option-label"]')?.textContent === label,
  );
  if (!found) throw new Error(`missing option ${label}`);
  return found;
};
const activeLabel = (root: HTMLElement): string | undefined => {
  const id = input(root).getAttribute('aria-activedescendant');
  const active = optionEls(root).find((option) => option.id === id);
  return active?.querySelector('[part="option-label"]')?.textContent ?? undefined;
};

/** Document.createEvent() resolves through the realm used by dispatchEvent (see docs/TESTING.md). */
function dispatch(target: EventTarget, type: string, init: EventInit & Record<string, unknown>) {
  const doc = (target as Node).ownerDocument ?? document;
  const EventConstructor = doc.createEvent('Event').constructor as {
    new (type: string, init?: EventInit): Event;
  };
  const event = new EventConstructor(type, init);
  for (const [key, value] of Object.entries(init)) {
    if (!(key in event)) Object.defineProperty(event, key, { value });
  }
  target.dispatchEvent(event);
  return event;
}
const press = (root: HTMLElement, key: string, extra: Record<string, unknown> = {}): Event =>
  dispatch(input(root), 'keydown', {
    key,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...extra,
  });
/** Types `text` as the user would: the inner input value changes and a composed `input` event follows. */
function type(root: HTMLElement, text: string): void {
  const field = input(root);
  field.value = text;
  dispatch(field, 'input', { bubbles: true, composed: true });
}

function recordHostEvents(root: HTMLElement) {
  const events: Array<{ type: string; composed: boolean; bubbles: boolean; value: string }> = [];
  for (const kind of ['input', 'change']) {
    root.addEventListener(kind, (event) =>
      events.push({
        type: kind,
        composed: event.composed,
        bubbles: event.bubbles,
        value: (root as ComboboxHost).value,
      }),
    );
  }
  return events;
}

const lastFormValue = (root: HTMLElement) => getTestInternals(root).setFormValue.at(-1);
const lastValidity = (root: HTMLElement) => getTestInternals(root).setValidity.at(-1);

describe('Given au-combobox structure', () => {
  it('AC-7.CX1 When rendered with F5, Then the input is the combobox and every IDREF resolves in one shadow root', async () => {
    const { root } = await renderCombobox();
    const field = input(root);
    const listbox = part(root, 'listbox');
    const label = part(root, 'label');

    expect(field).toHaveAttribute('role', 'combobox');
    expect(field).toHaveAttribute('aria-expanded', 'false');
    expect(field).toHaveAttribute('aria-autocomplete', 'list');
    expect(field).toHaveAttribute('autocomplete', 'off');
    expect(field.getAttribute('spellcheck')).toBe('false');
    expect(listbox).toHaveAttribute('role', 'listbox');
    expect(listbox.id).toBeTruthy();
    expect(field).toHaveAttribute('aria-controls', listbox.id);
    expect(root.shadowRoot?.getElementById(listbox.id)).toBe(listbox);
    expect(label.tagName).toBe('LABEL');
    expect(label).toHaveAttribute('for', field.id);
    expect(listbox).toHaveAttribute('aria-labelledby', label.id);
    expect(part(root, 'popup')).toHaveAttribute('popover', 'manual');
    expect(part(root, 'chevron')).toHaveAttribute('aria-hidden', 'true');
  });

  it('AC-7.CX1 When there is no label, Then aria-label names the input and the listbox', async () => {
    const { root } = await renderCombobox({ label: undefined, 'aria-label': 'Search countries' });

    expect(maybePart(root, 'label')).toBeNull();
    expect(input(root)).toHaveAttribute('aria-label', 'Search countries');
    expect(part(root, 'listbox')).toHaveAttribute('aria-label', 'Search countries');
  });

  it('AC-7.CX2 When open, Then the listbox holds 4 options with unique ids and France is aria-disabled', async () => {
    const { root } = await renderCombobox({ open: true });
    const options = optionEls(root);

    expect(options).toHaveLength(4);
    expect(new Set(options.map((option) => option.id)).size).toBe(4);
    expect(options.every((option) => option.getAttribute('role') === 'option')).toBe(true);
    expect(optionByLabel(root, 'France')).toHaveAttribute('aria-disabled', 'true');
    expect(optionByLabel(root, 'Germany')).not.toHaveAttribute('aria-disabled');
    expect(input(root)).toHaveAttribute('aria-expanded', 'true');
  });

  it('AC-7.CX2 When query is fi, Then only Finland renders and it is the active descendant', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });

    root.query = 'fi';
    await waitForChanges();

    expect(optionLabels(root)).toEqual(['Finland']);
    expect(input(root).getAttribute('aria-activedescendant')).toBe(
      optionByLabel(root, 'Finland').id,
    );
  });

  it('AC-7.CX2 When query is zz, Then there is no option, no active descendant and the status reads No results', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });

    root.query = 'zz';
    await waitForChanges();

    expect(optionEls(root)).toHaveLength(0);
    expect(input(root)).not.toHaveAttribute('aria-activedescendant');
    expect(part(root, 'status')).toHaveTextContent('No results');
  });

  it('AC-7.CX2 When query is f, Then France is skipped by the automatic selection and Finland is active', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });

    root.query = 'f';
    await waitForChanges();

    expect(optionLabels(root)).toEqual(['France', 'Finland']);
    expect(activeLabel(root)).toBe('Finland');
    expect(optionByLabel(root, 'Finland')).toHaveAttribute('data-active');
    expect(optionByLabel(root, 'France')).not.toHaveAttribute('data-active');
  });

  it('AC-7.CX2 When an option has a description, Then it renders in option-description', async () => {
    const { root } = await renderCombobox({
      open: true,
      options: [{ value: 'a', label: 'Alpha', description: 'First letter' }],
    });

    expect(
      optionByLabel(root, 'Alpha').querySelector('[part="option-description"]'),
    ).toHaveTextContent('First letter');
  });
});

describe('Given au-combobox commit and revert', () => {
  it('AC-7.CX3 When Enter is pressed on the active option, Then it commits and exactly one composed host change fires', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true, query: 'f' });
    const events = recordHostEvents(root);

    const keydown = press(root, 'Enter');
    await waitForChanges();

    expect(keydown.defaultPrevented).toBe(true);
    expect(root.value).toBe('fi');
    expect(root.query).toBe('Finland');
    expect(root.open).toBe(false);
    expect(optionByLabel(root, 'Finland')).toHaveAttribute('aria-selected', 'true');
    expect(events).toEqual([{ type: 'change', composed: true, bubbles: true, value: 'fi' }]);
  });

  it('AC-7.CX3 When the same option is committed again after reopening, Then no second change fires', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true, query: 'f' });
    press(root, 'Enter');
    await waitForChanges();
    const events = recordHostEvents(root);

    press(root, 'ArrowDown');
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(activeLabel(root)).toBe('Finland');
    press(root, 'Enter');
    await waitForChanges();

    expect(root.value).toBe('fi');
    expect(root.open).toBe(false);
    expect(events).toEqual([]);
  });

  it('AC-7.CX3 When Enter is pressed with no active option, Then the popup closes and nothing changes', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true, query: 'zz' });
    const events = recordHostEvents(root);

    press(root, 'Enter');
    await waitForChanges();

    expect(root.open).toBe(false);
    expect(root.value).toBe('');
    expect(events).toEqual([]);
  });

  it('AC-7.CX4 When value is de and the input is not focused, Then query is the label of that option', async () => {
    const { root } = await renderCombobox({ value: 'de' });

    expect(root.query).toBe('Germany');
    expect(input(root).value).toBe('Germany');
  });

  it('AC-7.CX4 When value is not among the options yet, Then it stays, and query follows once the option arrives, with no event', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'xx' });
    const events = recordHostEvents(root);
    expect(root.value).toBe('xx');
    expect(root.query).toBe('');

    root.options = [...F5, { value: 'xx', label: 'Extra' }];
    await waitForChanges();

    expect(root.value).toBe('xx');
    expect(root.query).toBe('Extra');
    root.value = 'de';
    await waitForChanges();
    expect(root.query).toBe('Germany');
    root.query = 'Ger';
    await waitForChanges();
    expect(events).toEqual([]);
  });

  it('AC-7.CX5 When the user edits the text and the input blurs, Then query reverts to the selected label and no change fires', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'de' });
    const events = recordHostEvents(root);
    dispatch(input(root), 'focus', {});
    type(root, 'Ger');
    await waitForChanges();
    expect(root.query).toBe('Ger');

    dispatch(input(root), 'blur', {});
    await waitForChanges();

    expect(root.query).toBe('Germany');
    expect(input(root).value).toBe('Germany');
    expect(root.value).toBe('de');
    expect(events.filter((event) => event.type === 'change')).toEqual([]);
  });

  it('AC-7.CX5 When the user types and blurs before Stencil renders, Then the typed text does not stay in the input', async () => {
    const { root, waitForChanges } = await renderCombobox();
    dispatch(input(root), 'focus', {});

    // No await between the keystroke and the blur: `query` goes '' -> 'xyz' -> '' before one render.
    type(root, 'xyz');
    dispatch(input(root), 'blur', {});
    await waitForChanges();

    expect(root.query).toBe('');
    expect(input(root).value).toBe('');
  });

  it('AC-7.CX5 When the user types text with no selection and blurs, Then the input is emptied', async () => {
    const { root, waitForChanges } = await renderCombobox();
    dispatch(input(root), 'focus', {});
    type(root, 'xyz');
    await waitForChanges();

    dispatch(input(root), 'blur', {});
    await waitForChanges();

    expect(root.query).toBe('');
    expect(root.value).toBe('');
  });

  it('AC-7.CX5 When the user empties the input and blurs, Then value is empty and one change fires', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'de' });
    const events = recordHostEvents(root);
    dispatch(input(root), 'focus', {});
    type(root, '');
    await waitForChanges();

    dispatch(input(root), 'blur', {});
    await waitForChanges();

    expect(root.value).toBe('');
    expect(root.query).toBe('');
    expect(events.filter((event) => event.type === 'change')).toHaveLength(1);
  });

  it('AC-7.CX5 When the user empties the input and presses Enter, Then value is empty and one change fires', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'de' });
    const events = recordHostEvents(root);
    dispatch(input(root), 'focus', {});
    type(root, '');
    await waitForChanges();

    press(root, 'Enter');
    await waitForChanges();

    expect(root.value).toBe('');
    expect(root.open).toBe(false);
    expect(events.filter((event) => event.type === 'change')).toHaveLength(1);
  });
});

describe('Given au-combobox keyboard', () => {
  it('AC-7.CX6 When ArrowDown is pressed on a closed combobox, Then it opens on the first option and the key is prevented', async () => {
    const { root, waitForChanges } = await renderCombobox();

    const keydown = press(root, 'ArrowDown');
    await waitForChanges();

    expect(keydown.defaultPrevented).toBe(true);
    expect(root.open).toBe(true);
    expect(activeLabel(root)).toBe('Germany');
  });

  it('AC-7.CX6 When ArrowDown repeats, Then the active option skips the disabled one and wraps; ArrowUp mirrors it', async () => {
    const { root, waitForChanges } = await renderCombobox();
    press(root, 'ArrowDown');
    await waitForChanges();

    const seen: Array<string | undefined> = [];
    for (let step = 0; step < 3; step += 1) {
      press(root, 'ArrowDown');
      await waitForChanges();
      seen.push(activeLabel(root));
    }
    expect(seen).toEqual(['Finland', 'Éire', 'Germany']);

    press(root, 'ArrowUp');
    await waitForChanges();
    expect(activeLabel(root)).toBe('Éire');
  });

  it('AC-7.CX6 When ArrowUp is pressed on a closed combobox, Then it opens on the last enabled option', async () => {
    const { root, waitForChanges } = await renderCombobox();

    press(root, 'ArrowUp');
    await waitForChanges();

    expect(root.open).toBe(true);
    expect(activeLabel(root)).toBe('Éire');
  });

  it('AC-7.CX6 When Alt+ArrowDown is pressed, Then it opens without moving, and Alt+ArrowUp closes', async () => {
    const { root, waitForChanges } = await renderCombobox();

    press(root, 'ArrowDown', { altKey: true });
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(activeLabel(root)).toBe('Germany');

    press(root, 'ArrowUp', { altKey: true });
    await waitForChanges();
    expect(root.open).toBe(false);
  });

  it('AC-7.CX6 When Home, End, ArrowLeft or ArrowRight is pressed, Then the key is not prevented (native caret keys)', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });

    for (const key of ['Home', 'End', 'ArrowLeft', 'ArrowRight']) {
      expect(press(root, key).defaultPrevented, key).toBe(false);
    }
    await waitForChanges();
    expect(root.open).toBe(true);
  });

  it('AC-7.CX6 When Tab is pressed while open, Then the popup closes without a commit', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true, query: 'f' });
    const events = recordHostEvents(root);

    const keydown = press(root, 'Tab');
    await waitForChanges();

    expect(keydown.defaultPrevented).toBe(false);
    expect(root.open).toBe(false);
    expect(root.value).toBe('');
    expect(events.filter((event) => event.type === 'change')).toEqual([]);
  });

  it('AC-7.CX6 When typing in the input, Then the popup opens, query is read by the host listener, and input is not re-dispatched', async () => {
    const { root, waitForChanges } = await renderCombobox();
    const seen: string[] = [];
    root.addEventListener('input', () => seen.push((root as ComboboxHost).query));

    type(root, 'fi');
    await waitForChanges();

    expect(seen).toEqual(['fi']);
    expect(root.open).toBe(true);
    expect(optionLabels(root)).toEqual(['Finland']);
  });

  it('AC-7.CX7 When Escape is pressed while open, Then the popup closes and the key is prevented', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });

    const keydown = press(root, 'Escape');
    await waitForChanges();

    expect(keydown.defaultPrevented).toBe(true);
    expect(root.open).toBe(false);
  });

  it('AC-7.CX7 When Escape is pressed while closed, Then it is not prevented', async () => {
    const { root } = await renderCombobox();

    expect(press(root, 'Escape').defaultPrevented).toBe(false);
  });

  it('AC-7.CX7 When a modifier other than Alt is held, Then the combobox ignores the key', async () => {
    const { root, waitForChanges } = await renderCombobox();

    expect(press(root, 'ArrowDown', { ctrlKey: true }).defaultPrevented).toBe(false);
    expect(press(root, 'ArrowDown', { metaKey: true }).defaultPrevented).toBe(false);
    await waitForChanges();
    expect(root.open).toBe(false);
  });
});

describe('Given au-combobox pointer', () => {
  it('AC-7.CX8 When an enabled option is clicked, Then it commits', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });
    const events = recordHostEvents(root);

    optionByLabel(root, 'Finland').click();
    await waitForChanges();

    expect(root.value).toBe('fi');
    expect(root.query).toBe('Finland');
    expect(root.open).toBe(false);
    expect(events.filter((event) => event.type === 'change')).toHaveLength(1);
  });

  it('AC-7.CX8 When the disabled option is clicked, Then nothing changes', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true });
    const events = recordHostEvents(root);

    optionByLabel(root, 'France').click();
    await waitForChanges();

    expect(root.value).toBe('');
    expect(root.open).toBe(true);
    expect(events).toEqual([]);
  });

  it('AC-7.CX8 When pointerdown lands inside the popup, Then it is prevented so the input keeps focus', async () => {
    const { root } = await renderCombobox({ open: true });

    const event = dispatch(part(root, 'popup'), 'pointerdown', { bubbles: true, cancelable: true });

    expect(event.defaultPrevented).toBe(true);
  });

  it('AC-7.CX8 When the input is clicked, Then the popup opens; when pointerdown lands outside, Then it closes', async () => {
    const { root, waitForChanges } = await renderCombobox();

    input(root).click();
    await waitForChanges();
    expect(root.open).toBe(true);

    dispatch(document.body, 'pointerdown', { bubbles: true, cancelable: true, composed: true });
    await waitForChanges();
    expect(root.open).toBe(false);
  });

  it('AC-7.CX8 When the chevron is clicked, Then the popup opens', async () => {
    const { root, waitForChanges } = await renderCombobox();

    part(root, 'chevron').click();
    await waitForChanges();

    expect(root.open).toBe(true);
  });

  it('AC-7.CX8 When open, Then the popup is shown natively with the field as the source and hidden again when it closes', async () => {
    const { root, waitForChanges } = await renderCombobox();

    root.open = true;
    await waitForChanges();
    expect(stub.showPopover).toHaveBeenCalledTimes(1);
    expect(stub.hidePopover).not.toHaveBeenCalled();

    root.open = false;
    await waitForChanges();
    expect(stub.hidePopover).toHaveBeenCalledTimes(1);
  });
});

describe('Given au-combobox in a form', () => {
  it('AC-7.CX9 When value is fi with a name, Then the form value is fi, and null without a value', async () => {
    const { root, waitForChanges } = await renderCombobox({ name: 'country', value: 'fi' });
    expect(lastFormValue(root)).toEqual(['fi']);

    root.value = '';
    await waitForChanges();
    expect(lastFormValue(root)).toEqual([null]);
  });

  it('AC-7.CX9 When required and no value, Then valueMissing is recorded with the default message and the input as anchor', async () => {
    const { root } = await renderCombobox({ required: true });
    const [flags, message, anchor] = lastValidity(root) as [ValidityStateFlags, string, Element];

    expect(flags.valueMissing).toBe(true);
    expect(message).toBe('Please check this field.');
    expect(anchor).toBe(input(root));
  });

  it('AC-7.CX9 When required and a value is set, Then the validity is cleared', async () => {
    const { root } = await renderCombobox({ required: true, value: 'de' });

    expect(lastValidity(root)).toEqual([{}]);
  });

  it('AC-7.CX9 When disabled, Then the form value is null and the input is disabled', async () => {
    const { root } = await renderCombobox({ value: 'fi', disabled: true });

    expect(lastFormValue(root)).toEqual([null]);
    expect(input(root).disabled).toBe(true);
  });

  it('AC-7.CX9 When the form resets, Then the initial value and label return and nothing is dispatched', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'de' });
    const events = recordHostEvents(root);
    root.value = 'fi';
    await waitForChanges();
    expect(root.query).toBe('Finland');

    root.formResetCallback();
    await waitForChanges();

    expect(root.value).toBe('de');
    expect(root.query).toBe('Germany');
    expect(events).toEqual([]);
  });

  it('AC-7.CX9 When the browser restores state, Then value and its label come back', async () => {
    const { root, waitForChanges } = await renderCombobox();

    root.formStateRestoreCallback('fi', 'restore');
    await waitForChanges();

    expect(root.value).toBe('fi');
    expect(root.query).toBe('Finland');
  });
});

describe('Given au-combobox announcements', () => {
  const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
    toFake: ['setTimeout', 'clearTimeout', 'Date'],
  };
  async function settle(waitForChanges: () => Promise<void>, ms = 0): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    await waitForChanges();
  }
  const WRITE = ANNOUNCE_SETTLE + ANNOUNCE_GAP;

  it('AC-7.CX10 When the user types f and then fi, Then 2 results and then 1 result are announced politely', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox();
    const recorder = recordAnnouncements(document);

    type(root, 'f');
    await settle(waitForChanges, WRITE);
    type(root, 'fi');
    await settle(waitForChanges, WRITE + 500);
    recorder.stop();

    expect(recorder.records.map(({ text, politeness }) => ({ text, politeness }))).toEqual([
      { text: '2 results', politeness: 'polite' },
      { text: '1 result', politeness: 'polite' },
    ]);
  });

  it('AC-7.CX10 When a count changes faster than the announcer writes, Then only the last count is written', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox();
    const recorder = recordAnnouncements(document);

    type(root, 'f');
    await waitForChanges();
    type(root, 'fi');
    await settle(waitForChanges, WRITE + 500);
    recorder.stop();

    expect(recorder.records.map(({ text }) => text)).toEqual(['1 result']);
  });

  it('AC-7.CX10 When loading becomes true while open, Then only the loading text is announced and the listbox is busy', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox({ open: true });
    await settle(waitForChanges, WRITE + 500);
    const recorder = recordAnnouncements(document);

    root.loading = true;
    await settle(waitForChanges, WRITE);
    recorder.stop();

    expect(recorder.records.map(({ text }) => text)).toEqual(['Loading…']);
    expect(part(root, 'listbox')).toHaveAttribute('aria-busy', 'true');
    expect(part(root, 'status')).toHaveTextContent('Loading…');
  });

  it('AC-7.CX10 When the combobox is closed, Then nothing is announced as the options change', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox();
    const recorder = recordAnnouncements(document);

    root.options = [{ value: 'a', label: 'Alpha' }];
    root.loading = true;
    await settle(waitForChanges, WRITE + 500);
    recorder.stop();

    expect(recorder.records).toEqual([]);
  });

  it('AC-7.CX10 When the labels are localized, Then they are announced and shown', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox({
      resultsLabel: '{count} Treffer',
      noResultsLabel: 'Keine Treffer',
    });
    const recorder = recordAnnouncements(document);

    type(root, 'zz');
    await settle(waitForChanges, WRITE);
    recorder.stop();

    expect(recorder.records.map(({ text }) => text)).toEqual(['Keine Treffer']);
    expect(part(root, 'status')).toHaveTextContent('Keine Treffer');
  });
});

describe('Given au-combobox states', () => {
  it('AC-7.CX11 When readonly, Then ArrowDown and a click never open the popup and the input is read-only', async () => {
    const { root, waitForChanges } = await renderCombobox({ readonly: true });

    press(root, 'ArrowDown');
    input(root).click();
    await waitForChanges();

    expect(root.open).toBe(false);
    expect(input(root).readOnly).toBe(true);
  });

  it('AC-7.CX11 When disabled, Then the popup never opens', async () => {
    const { root, waitForChanges } = await renderCombobox({ disabled: true });

    press(root, 'ArrowDown');
    await waitForChanges();

    expect(root.open).toBe(false);
  });

  it('AC-7.CX11 When the filter is invalid, Then it behaves as contains; none shows every option', async () => {
    const { root, waitForChanges } = await renderCombobox({ open: true, filter: 'fuzzy' });
    root.query = 'fi';
    await waitForChanges();
    expect(optionLabels(root)).toEqual(['Finland']);

    root.filter = 'none';
    await waitForChanges();
    expect(optionLabels(root)).toEqual(['Germany', 'France', 'Finland', 'Éire']);
  });

  it('AC-7.CX11 When a hint and an error are set, Then the input is described by them and marked invalid', async () => {
    const { root } = await renderCombobox({ hint: 'Pick one', error: 'Required' });
    const described = input(root).getAttribute('aria-describedby') ?? '';

    expect(described.split(' ')).toEqual([part(root, 'hint').id, part(root, 'error').id]);
    expect(input(root)).toHaveAttribute('aria-invalid', 'true');
    expect(part(root, 'error')).toHaveAttribute('aria-live', 'polite');
  });
});

describe('Given au-combobox reopened on an unedited selected label', () => {
  const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
    toFake: ['setTimeout', 'clearTimeout', 'Date'],
  };
  const ALL = ['Germany', 'France', 'Finland', 'Éire'];
  async function settle(waitForChanges: () => Promise<void>, ms = 0): Promise<void> {
    await vi.advanceTimersByTimeAsync(ms);
    await waitForChanges();
  }
  const WRITE = ANNOUNCE_SETTLE + ANNOUNCE_GAP;

  it('AC-7.CX19 When ArrowDown opens a combobox showing Finland, Then every option is listed with Finland active and 4 results announced, and the first edit filters', async () => {
    vi.useFakeTimers(FAKE_TIMERS);
    const { root, waitForChanges } = await renderCombobox({ value: 'fi' });
    await settle(waitForChanges, WRITE + 500);
    expect(root.query).toBe('Finland');
    const recorder = recordAnnouncements(document);

    dispatch(input(root), 'focus', {});
    press(root, 'ArrowDown');
    await settle(waitForChanges, WRITE);

    expect(root.open).toBe(true);
    expect(optionLabels(root)).toEqual(ALL);
    expect(activeLabel(root)).toBe('Finland');
    expect(optionByLabel(root, 'Finland')).toHaveAttribute('aria-selected', 'true');
    expect(recorder.records.map(({ text }) => text)).toEqual(['4 results']);

    // The first user edit starts filtering, even though the text is one character from the label.
    type(root, 'Finlan');
    await settle(waitForChanges, WRITE);
    recorder.stop();
    expect(optionLabels(root)).toEqual(['Finland']);
  });

  it('AC-7.CX19 When the edit is abandoned with Escape and a blur, Then reopening lists every option again', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'fi' });
    dispatch(input(root), 'focus', {});
    press(root, 'ArrowDown');
    await waitForChanges();
    type(root, 'Finlan');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(['Finland']);

    press(root, 'Escape');
    await waitForChanges();
    expect(root.open).toBe(false);
    dispatch(input(root), 'blur', {});
    await waitForChanges();
    expect(root.query).toBe('Finland');

    dispatch(input(root), 'focus', {});
    press(root, 'ArrowDown');
    await waitForChanges();
    expect(root.open).toBe(true);
    expect(optionLabels(root)).toEqual(ALL);
    expect(activeLabel(root)).toBe('Finland');
  });

  it('AC-7.CX19 When a new selection is committed, Then reopening lists every option', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'fi' });
    dispatch(input(root), 'focus', {});
    type(root, 'ger');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(['Germany']);
    press(root, 'Enter');
    await waitForChanges();
    expect(root.query).toBe('Germany');

    press(root, 'ArrowDown');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(ALL);
    expect(activeLabel(root)).toBe('Germany');
  });

  it('AC-7.CX19 When filter is none, Then the list is the options as given in every step', async () => {
    const { root, waitForChanges } = await renderCombobox({ value: 'fi', filter: 'none' });
    dispatch(input(root), 'focus', {});
    press(root, 'ArrowDown');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(ALL);

    type(root, 'Finlan');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(ALL);

    press(root, 'Escape');
    dispatch(input(root), 'blur', {});
    await waitForChanges();
    dispatch(input(root), 'focus', {});
    press(root, 'ArrowDown');
    await waitForChanges();
    expect(optionLabels(root)).toEqual(ALL);
  });
});
