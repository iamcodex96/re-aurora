import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type RadioHost = HTMLElement & { value: string; checked: boolean; disabled: boolean };
type GroupHost = HTMLElement & { value: string | undefined; disabled: boolean };

interface RadioSpec {
  value: string;
  props?: Record<string, unknown>;
}

const ABC: RadioSpec[] = [{ value: 'a' }, { value: 'b' }, { value: 'c' }];

/** The spec fixture: a group labelled "Plan" with the given radios (a, b and c by default). */
async function renderGroup(groupProps: Record<string, unknown> = {}, radios: RadioSpec[] = ABC) {
  const result = await render(
    h(
      'au-radio-group',
      { label: 'Plan', ...groupProps },
      ...radios.map(({ value, props }) => h('au-radio', { value, label: value, ...props })),
    ),
  );
  await result.waitForChanges();
  const root = result.root as GroupHost;
  const items = Array.from(root.querySelectorAll('au-radio')) as RadioHost[];
  return { ...result, root, items };
}

const part = (root: HTMLElement, name: string): Element | null | undefined =>
  root.shadowRoot?.querySelector(`[part="${name}"]`);

const lastFormValue = (root: HTMLElement) => getTestInternals(root).setFormValue.at(-1);
const lastValidity = (root: HTMLElement) => getTestInternals(root).setValidity.at(-1);

/** Resolves on the next `slotchange` of the group's slot, then lets Stencil settle. */
async function nextSlotChange(root: HTMLElement): Promise<void> {
  const slot = root.shadowRoot?.querySelector('slot');
  await new Promise<void>((resolve) => {
    slot?.addEventListener('slotchange', () => resolve(), { once: true });
    setTimeout(resolve, 200);
  });
}

describe('Given au-radio-group with three radios', () => {
  it('AC-2.R1 When rendered, Then the radiogroup is labelled by the label and each radio has role radio, aria-checked false and an aria-hidden indicator', async () => {
    const { root, items } = await renderGroup();
    const group = part(root, 'group');
    const label = part(root, 'label');

    expect(group).toHaveAttribute('role', 'radiogroup');
    expect(label?.id).toBeTruthy();
    expect(group).toHaveAttribute('aria-labelledby', label?.id ?? 'missing');
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).toHaveAttribute('role', 'radio');
      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(item.shadowRoot?.querySelector('[part="indicator"]')).toHaveAttribute(
        'aria-hidden',
        'true',
      );
    }
  });

  it('AC-2.R2 When there is no value, Then the first radio is the only tab stop', async () => {
    const { items } = await renderGroup();

    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
  });

  it('AC-2.R2 When the value is b, Then b is checked, reflected and the only tab stop', async () => {
    const { root, items } = await renderGroup({ value: 'b' });
    const [a, b, c] = items as [RadioHost, RadioHost, RadioHost];

    expect(root.value).toBe('b');
    expect(b).toHaveAttribute('aria-checked', 'true');
    expect(b).toHaveAttribute('checked');
    expect(b.checked).toBe(true);
    expect(a).toHaveAttribute('aria-checked', 'false');
    expect(c).toHaveAttribute('aria-checked', 'false');
    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
  });

  it('AC-2.R3 When there is no group value and radio c has a checked attribute, Then the group value is c and c is the tab stop', async () => {
    const { root, items } = await renderGroup({}, [
      { value: 'a' },
      { value: 'b' },
      { value: 'c', props: { checked: true } },
    ]);

    expect(root.value).toBe('c');
    expect(items[2]).toHaveAttribute('aria-checked', 'true');
    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual(['-1', '-1', '0']);
  });

  it('AC-2.R4 When radio a is disabled, Then it has aria-disabled and no tabindex, b is the tab stop and a.disabled stays true', async () => {
    const { items } = await renderGroup({}, [
      { value: 'a', props: { disabled: true } },
      { value: 'b' },
      { value: 'c' },
    ]);
    const [a, b, c] = items as [RadioHost, RadioHost, RadioHost];

    expect(a).toHaveAttribute('aria-disabled', 'true');
    expect(a).not.toHaveAttribute('tabindex');
    expect(b).toHaveAttribute('tabindex', '0');
    expect(c).toHaveAttribute('tabindex', '-1');
    expect(b).not.toHaveAttribute('aria-disabled');
    expect(a.disabled).toBe(true);
  });

  it('AC-2.R5 When the group is disabled, Then every radio is aria-disabled without tabindex, its own disabled stays false, and removing disabled restores the tab stop', async () => {
    const { root, items, setProps, waitForChanges } = await renderGroup({ disabled: true });

    expect(part(root, 'group')).toHaveAttribute('aria-disabled', 'true');
    for (const item of items) {
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).not.toHaveAttribute('tabindex');
      expect(item.disabled).toBe(false);
    }

    await setProps({ disabled: false });
    await waitForChanges();

    expect(part(root, 'group')).not.toHaveAttribute('aria-disabled');
    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    for (const item of items) expect(item).not.toHaveAttribute('aria-disabled');
  });

  it('AC-2.R6 When the value is set programmatically from b to c, Then c is checked, b is not and no input or change fires', async () => {
    const { root, items, waitForChanges } = await renderGroup({ value: 'b' });
    const observed: string[] = [];
    root.addEventListener('input', () => observed.push('input'));
    root.addEventListener('change', () => observed.push('change'));

    root.value = 'c';
    await waitForChanges();

    expect(items[2]).toHaveAttribute('aria-checked', 'true');
    expect(items[1]).toHaveAttribute('aria-checked', 'false');
    expect(items.map((item) => item.getAttribute('tabindex'))).toEqual(['-1', '-1', '0']);
    expect(observed).toEqual([]);
  });

  it('AC-2.R7 When b.checked is set to true, Then the group value is b and nothing fires; When it is set to false, Then the value is undefined', async () => {
    const { root, items, waitForChanges } = await renderGroup({ value: 'a' });
    const [a, b] = items as [RadioHost, RadioHost];
    const observed: string[] = [];
    root.addEventListener('input', () => observed.push('input'));
    root.addEventListener('change', () => observed.push('change'));

    b.checked = true;
    await waitForChanges();

    expect(root.value).toBe('b');
    expect(b).toHaveAttribute('aria-checked', 'true');
    expect(a).toHaveAttribute('aria-checked', 'false');
    expect(observed).toEqual([]);

    b.checked = false;
    await waitForChanges();

    expect(root.value).toBeUndefined();
    expect(b).toHaveAttribute('aria-checked', 'false');
    expect(observed).toEqual([]);
  });

  it('AC-2.R7 When checked is set on a disabled radio, Then the group value does not change', async () => {
    const { root, items, waitForChanges } = await renderGroup({ value: 'a' }, [
      { value: 'a' },
      { value: 'b', props: { disabled: true } },
    ]);

    (items[1] as RadioHost).checked = true;
    await waitForChanges();

    expect(root.value).toBe('a');
    expect(items[1]).toHaveAttribute('aria-checked', 'false');
  });

  it('AC-2.R8 When the value is b, Then setFormValue receives b', async () => {
    const { root } = await renderGroup({ name: 'plan', value: 'b' });

    expect(lastFormValue(root)).toEqual(['b']);
  });

  it('AC-2.R8 When the value matches no radio, only a disabled radio, or the group is disabled, Then setFormValue receives null', async () => {
    const unmatched = await renderGroup({ name: 'plan', value: 'zzz' });
    expect(lastFormValue(unmatched.root)).toEqual([null]);
    expect(unmatched.root.value).toBe('zzz');

    const onlyDisabled = await renderGroup({ name: 'plan', value: 'a' }, [
      { value: 'a', props: { disabled: true } },
      { value: 'b' },
    ]);
    expect(lastFormValue(onlyDisabled.root)).toEqual([null]);
    expect(onlyDisabled.root.value).toBe('a');

    const disabledGroup = await renderGroup({ name: 'plan', value: 'b', disabled: true });
    expect(lastFormValue(disabledGroup.root)).toEqual([null]);
    expect(disabledGroup.root.value).toBe('b');
  });

  it('AC-2.R9 When required and nothing is selected, Then valueMissing is recorded with the default message and radio a as the anchor', async () => {
    const { root, items } = await renderGroup({ required: true });

    const [flags, message, anchor] = lastValidity(root) ?? [];
    expect((flags as ValidityStateFlags).valueMissing).toBe(true);
    expect(message).toBe('Please check this field.');
    expect(anchor).toBe(items[0]);
  });

  it('AC-2.R9 When invalid-message is set, Then it is the recorded message', async () => {
    const { root } = await renderGroup({ required: true, 'invalid-message': 'Bitte wählen.' });

    expect(lastValidity(root)?.[1]).toBe('Bitte wählen.');
  });

  it('AC-2.R9 When required and a radio is selected, Then validity is cleared', async () => {
    const { root } = await renderGroup({ required: true, value: 'a' });

    expect(lastValidity(root)).toEqual([{}]);
  });

  it('AC-2.R10 When hint and error are set, Then the radiogroup is described by both, invalid, and the error is polite', async () => {
    const { root } = await renderGroup({ hint: 'Pick one.', error: 'Required.' });
    const group = part(root, 'group');
    const hint = part(root, 'hint');
    const error = part(root, 'error');

    expect(group?.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(group?.getAttribute('aria-describedby')).toContain(error?.id ?? 'missing');
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(error).toHaveAttribute('aria-live', 'polite');
    expect(error).toHaveTextContent('Required.');
    expect(hint).toHaveTextContent('Pick one.');
  });

  it('AC-2.R10 When required, Then aria-required is set and the star marker is aria-hidden', async () => {
    const { root } = await renderGroup({ required: true });
    const marker = part(root, 'label')?.querySelector('[aria-hidden="true"]');

    expect(part(root, 'group')).toHaveAttribute('aria-required', 'true');
    expect(marker).toHaveTextContent('*');
  });

  it('AC-2.R11 When there is no label but aria-label is set, Then the radiogroup uses aria-label and has no aria-labelledby', async () => {
    const { root } = await renderGroup({ label: undefined, 'aria-label': 'Plan' });

    expect(part(root, 'group')).toHaveAttribute('aria-label', 'Plan');
    expect(part(root, 'group')).not.toHaveAttribute('aria-labelledby');
  });

  it('AC-2.R11 When a label exists, Then aria-label is omitted', async () => {
    const { root } = await renderGroup({ 'aria-label': 'Other' });

    expect(part(root, 'group')).not.toHaveAttribute('aria-label');
  });

  it('AC-2.R11 When orientation is diagonal, Then the vertical layout class applies; When horizontal, Then the horizontal one', async () => {
    const diagonal = await renderGroup({ orientation: 'diagonal' });
    expect(part(diagonal.root, 'base')).toHaveClass('radio-group--vertical');
    expect(part(diagonal.root, 'base')).not.toHaveClass('radio-group--horizontal');

    const horizontal = await renderGroup({ orientation: 'horizontal' });
    expect(part(horizontal.root, 'base')).toHaveClass('radio-group--horizontal');
  });

  it('AC-2.R13 When a radio is appended, Then it gets tabindex -1 and aria-checked false', async () => {
    const { root, items } = await renderGroup({ value: 'a' });
    const added = root.ownerDocument.createElement('au-radio') as RadioHost;
    added.setAttribute('value', 'd');

    root.appendChild(added);
    await nextSlotChange(root);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(added).toHaveAttribute('tabindex', '-1');
    expect(added).toHaveAttribute('aria-checked', 'false');
    expect(items[0]).toHaveAttribute('tabindex', '0');
  });

  it('AC-2.R13 When the checked radio is removed, Then the form value is null and the first remaining radio is the tab stop', async () => {
    const { root, items } = await renderGroup({ name: 'plan', value: 'b' });
    expect(lastFormValue(root)).toEqual(['b']);

    items[1]?.remove();
    await nextSlotChange(root);
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(lastFormValue(root)).toEqual([null]);
    expect(items[0]).toHaveAttribute('tabindex', '0');
    expect(items[2]).toHaveAttribute('tabindex', '-1');
  });

  it('AC-2.R28 When two radios share the value x and the group value is set to x, Then only the first is checked and the value stays x', async () => {
    const { root, items, waitForChanges } = await renderGroup({}, [
      { value: 'x' },
      { value: 'x' },
      { value: 'y' },
    ]);

    root.value = 'x';
    await waitForChanges();

    expect(items[0]).toHaveAttribute('aria-checked', 'true');
    expect(items[1]).toHaveAttribute('aria-checked', 'false');
    expect(items[0]?.checked).toBe(true);
    expect(items[1]?.checked).toBe(false);
    expect(root.value).toBe('x');
  });
});
