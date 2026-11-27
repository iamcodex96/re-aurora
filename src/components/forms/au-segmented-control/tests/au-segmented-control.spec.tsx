import { describe, expect, h, it, render } from '@stencil/vitest';
import { getTestInternals } from '../../../../../tests/helpers/form-associated-custom-elements';

type OptionHost = HTMLElement & {
  value: string;
  selected: boolean;
  disabled: boolean;
  mode: string;
};
type ControlHost = HTMLElement & {
  value: string | undefined;
  values: string[];
  multiple: boolean;
  disabled: boolean;
  name: string | undefined;
};

interface OptionSpec {
  value: string;
  label?: string;
  props?: Record<string, unknown>;
}

/** Fixture F1 of the spec: list, grid and board, labelled List, Grid and Board. */
const F1: OptionSpec[] = [
  { value: 'list', label: 'List' },
  { value: 'grid', label: 'Grid' },
  { value: 'board', label: 'Board' },
];

/**
 * The spec fixture: a control labelled "View" with the given options. It first checks that the tags
 * are registered, so a missing element fails here instead of waiting forever in `render()`.
 */
async function renderControl(
  controlProps: Record<string, unknown> = {},
  options: OptionSpec[] = F1,
) {
  expect(
    customElements.get('au-segmented-control'),
    'au-segmented-control must be a registered custom element',
  ).toBeDefined();
  expect(
    customElements.get('au-segmented-option'),
    'au-segmented-option must be a registered custom element',
  ).toBeDefined();
  const result = await render(
    h(
      'au-segmented-control',
      { label: 'View', ...controlProps },
      ...options.map(({ value, label, props }) =>
        h('au-segmented-option', { value, ...(label !== undefined && { label }), ...props }),
      ),
    ),
  );
  await result.waitForChanges();
  const root = result.root as ControlHost;
  const items = Array.from(root.querySelectorAll('au-segmented-option')) as OptionHost[];
  return { ...result, root, items };
}

const part = (root: HTMLElement, name: string): Element | null | undefined =>
  root.shadowRoot?.querySelector(`[part="${name}"]`);

const lastFormValue = (root: HTMLElement) => getTestInternals(root).setFormValue.at(-1);
const lastValidity = (root: HTMLElement) => getTestInternals(root).setValidity.at(-1);

const tabindexes = (items: HTMLElement[]) => items.map((item) => item.getAttribute('tabindex'));

/** Records the `input` and `change` events a host dispatches. */
function recordEvents(root: HTMLElement): string[] {
  const observed: string[] = [];
  root.addEventListener('input', () => observed.push('input'));
  root.addEventListener('change', () => observed.push('change'));
  return observed;
}

describe('Given au-segmented-control with the options of F1', () => {
  it('AC-7.SG1 When rendered, Then the radiogroup is labelled by the label, each option is a radio with aria-checked false and mode radio, and list is the only tab stop', async () => {
    const { root, items } = await renderControl();
    const group = part(root, 'group');
    const label = part(root, 'label');

    expect(group).toHaveAttribute('role', 'radiogroup');
    expect(label?.id).toBeTruthy();
    expect(group).toHaveAttribute('aria-labelledby', label?.id ?? 'missing');
    expect(items).toHaveLength(3);
    for (const item of items) {
      expect(item).toHaveAttribute('role', 'radio');
      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(item.mode).toBe('radio');
    }
    expect(tabindexes(items)).toEqual(['0', '-1', '-1']);
  });

  it('AC-7.SG2 When multiple is set, Then the wrapper is role group and every option is a button with aria-pressed false and no aria-checked; When multiple is removed, Then the radios return', async () => {
    const { root, items, setProps, waitForChanges } = await renderControl({ multiple: true });

    expect(part(root, 'group')).toHaveAttribute('role', 'group');
    for (const item of items) {
      expect(item).toHaveAttribute('role', 'button');
      expect(item).toHaveAttribute('aria-pressed', 'false');
      expect(item).not.toHaveAttribute('aria-checked');
      expect(item.mode).toBe('toggle');
    }

    await setProps({ multiple: false });
    await waitForChanges();

    expect(part(root, 'group')).toHaveAttribute('role', 'radiogroup');
    for (const item of items) {
      expect(item).toHaveAttribute('role', 'radio');
      expect(item).toHaveAttribute('aria-checked', 'false');
      expect(item).not.toHaveAttribute('aria-pressed');
      expect(item.mode).toBe('radio');
    }
  });

  it('AC-7.SG3 When the value is grid, Then grid is selected, aria-checked true and the only tab stop', async () => {
    const { root, items } = await renderControl({ value: 'grid' });
    const [list, grid, board] = items as [OptionHost, OptionHost, OptionHost];

    expect(root.value).toBe('grid');
    expect(grid).toHaveAttribute('selected');
    expect(grid.selected).toBe(true);
    expect(grid).toHaveAttribute('aria-checked', 'true');
    expect(list).toHaveAttribute('aria-checked', 'false');
    expect(board).toHaveAttribute('aria-checked', 'false');
    expect(tabindexes(items)).toEqual(['-1', '0', '-1']);
  });

  it('AC-7.SG3 When there is no value and board has a selected attribute, Then the group value is board', async () => {
    const { root, items } = await renderControl({}, [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid' },
      { value: 'board', label: 'Board', props: { selected: true } },
    ]);

    expect(root.value).toBe('board');
    expect(items[2]).toHaveAttribute('aria-checked', 'true');
    expect(tabindexes(items)).toEqual(['-1', '-1', '0']);
  });

  it('AC-7.SG4 When multiple has list and board selected, Then values is [list, board], both are pressed and value is undefined', async () => {
    const { root, items } = await renderControl({ multiple: true }, [
      { value: 'list', label: 'List', props: { selected: true } },
      { value: 'grid', label: 'Grid' },
      { value: 'board', label: 'Board', props: { selected: true } },
    ]);

    expect(root.values).toEqual(['list', 'board']);
    expect(root.value).toBeUndefined();
    expect(items.map((item) => item.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'true',
    ]);
  });

  it('AC-7.SG4 When values is set to [grid] from code, Then only grid is pressed and no input or change fires', async () => {
    const { root, items, waitForChanges } = await renderControl({ multiple: true }, [
      { value: 'list', label: 'List', props: { selected: true } },
      { value: 'grid', label: 'Grid' },
      { value: 'board', label: 'Board', props: { selected: true } },
    ]);
    const observed = recordEvents(root);

    root.values = ['grid'];
    await waitForChanges();

    expect(items.map((item) => item.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
    ]);
    expect(observed).toEqual([]);
  });

  it('AC-7.SG4 When a value is set in the wrong mode, Then it is ignored', async () => {
    const single = await renderControl({ value: 'list' });
    single.root.values = ['grid'];
    await single.waitForChanges();
    expect(single.root.values).toEqual([]);
    expect(single.root.value).toBe('list');

    const multiple = await renderControl({ multiple: true });
    multiple.root.value = 'grid';
    await multiple.waitForChanges();
    expect(multiple.root.value).toBeUndefined();
    expect(multiple.items.map((item) => item.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('AC-7.SG4 When multiple is switched at runtime, Then the state converts and nothing fires', async () => {
    const { root, items, waitForChanges } = await renderControl({ value: 'grid' });
    const observed = recordEvents(root);

    root.multiple = true;
    await waitForChanges();
    expect(root.values).toEqual(['grid']);
    expect(root.value).toBeUndefined();
    expect(items[1]).toHaveAttribute('aria-pressed', 'true');

    root.values = ['board', 'list'];
    await waitForChanges();
    root.multiple = false;
    await waitForChanges();
    expect(root.value).toBe('board');
    expect(root.values).toEqual([]);
    expect(items[2]).toHaveAttribute('aria-checked', 'true');
    expect(observed).toEqual([]);
  });

  it('AC-7.SG5 When value is set from code, or board.selected is set, Then board is checked, list is not and no input or change fires', async () => {
    const { root, items, waitForChanges } = await renderControl({ value: 'list' });
    const [list, , board] = items as [OptionHost, OptionHost, OptionHost];
    const observed = recordEvents(root);

    root.value = 'board';
    await waitForChanges();
    expect(board).toHaveAttribute('aria-checked', 'true');
    expect(list).toHaveAttribute('aria-checked', 'false');

    root.value = 'list';
    await waitForChanges();
    board.selected = true;
    await waitForChanges();

    expect(root.value).toBe('board');
    expect(board).toHaveAttribute('aria-checked', 'true');
    expect(list).toHaveAttribute('aria-checked', 'false');
    expect(observed).toEqual([]);
  });

  it('AC-7.SG5 When board.selected is set to false, Then the value is undefined', async () => {
    const { root, items, waitForChanges } = await renderControl({ value: 'board' });
    const observed = recordEvents(root);

    (items[2] as OptionHost).selected = false;
    await waitForChanges();

    expect(root.value).toBeUndefined();
    expect(items[2]).toHaveAttribute('aria-checked', 'false');
    expect(observed).toEqual([]);
  });

  it('AC-7.SG5 When two options share the value x and the value is x, Then only the first is selected and the value stays x', async () => {
    const { root, items, waitForChanges } = await renderControl({}, [
      { value: 'x', label: 'One' },
      { value: 'x', label: 'Two' },
      { value: 'y', label: 'Three' },
    ]);

    root.value = 'x';
    await waitForChanges();

    expect(items[0]).toHaveAttribute('aria-checked', 'true');
    expect(items[1]).toHaveAttribute('aria-checked', 'false');
    expect(items[0]?.selected).toBe(true);
    expect(items[1]?.selected).toBe(false);
    expect(root.value).toBe('x');
  });

  it('AC-7.SG6 When name is view and value is grid, Then the last setFormValue is grid', async () => {
    const { root } = await renderControl({ name: 'view', value: 'grid' });

    expect(lastFormValue(root)).toEqual(['grid']);
  });

  it('AC-7.SG6 When multiple, name is tags and list and board are selected, Then the form value is a FormData with both entries and it is the restore state', async () => {
    const { root } = await renderControl({ multiple: true, name: 'tags' }, [
      { value: 'list', label: 'List', props: { selected: true } },
      { value: 'grid', label: 'Grid' },
      { value: 'board', label: 'Board', props: { selected: true } },
    ]);

    const [value, state] = lastFormValue(root) ?? [];
    expect(value).toBeInstanceOf(FormData);
    expect((value as FormData).getAll('tags')).toEqual(['list', 'board']);
    expect(state).toBe(value);
  });

  it('AC-7.SG6 When name is removed, Then the form value is null; When name is t2, Then it is rebuilt under t2', async () => {
    const { root, waitForChanges } = await renderControl({ multiple: true, name: 'tags' }, [
      { value: 'list', label: 'List', props: { selected: true } },
      { value: 'grid', label: 'Grid' },
    ]);

    root.name = undefined;
    await waitForChanges();
    expect(lastFormValue(root)).toEqual([null]);

    root.name = 't2';
    await waitForChanges();
    const [value] = lastFormValue(root) ?? [];
    expect((value as FormData).getAll('t2')).toEqual(['list']);
    expect((value as FormData).getAll('tags')).toEqual([]);
  });

  it('AC-7.SG6 When the group is disabled, or the value matches only a disabled option, Then the form value is null', async () => {
    const disabled = await renderControl({ name: 'view', value: 'grid', disabled: true });
    expect(lastFormValue(disabled.root)).toEqual([null]);

    const multiple = await renderControl({ multiple: true, name: 'tags', disabled: true }, [
      { value: 'list', label: 'List', props: { selected: true } },
    ]);
    expect(lastFormValue(multiple.root)).toEqual([null]);

    const onlyDisabled = await renderControl({ name: 'view', value: 'list' }, [
      { value: 'list', label: 'List', props: { disabled: true } },
      { value: 'grid', label: 'Grid' },
    ]);
    expect(lastFormValue(onlyDisabled.root)).toEqual([null]);
    expect(onlyDisabled.root.value).toBe('list');
  });

  it('AC-7.SG7 When required and nothing is selected, Then valueMissing is recorded with the default message and the tab-stop option as the anchor', async () => {
    const { root, items } = await renderControl({ required: true });

    const [flags, message, anchor] = lastValidity(root) ?? [];
    expect((flags as ValidityStateFlags).valueMissing).toBe(true);
    expect(message).toBe('Please check this field.');
    expect(anchor).toBe(items[0]);
  });

  it('AC-7.SG7 When required and an option is selected, Then validity is cleared', async () => {
    const { root } = await renderControl({ required: true, value: 'grid' });

    expect(lastValidity(root)).toEqual([{}]);
  });

  it('AC-7.SG7 When multiple and required, Then validity is cleared whatever the selection', async () => {
    const { root } = await renderControl({ multiple: true, required: true });

    expect(lastValidity(root)).toEqual([{}]);
  });

  it('AC-7.SG7 When invalid and invalid-message is set, Then a custom error is recorded in both modes', async () => {
    const single = await renderControl({ invalid: true, 'invalid-message': 'Bitte wählen.' });
    const [singleFlags, singleMessage] = lastValidity(single.root) ?? [];
    expect((singleFlags as ValidityStateFlags).customError).toBe(true);
    expect(singleMessage).toBe('Bitte wählen.');

    const multiple = await renderControl({
      multiple: true,
      invalid: true,
      'invalid-message': 'Bitte wählen.',
    });
    expect((lastValidity(multiple.root)?.[0] as ValidityStateFlags).customError).toBe(true);
  });

  it('AC-7.SG8 When grid is disabled, Then it has aria-disabled and no tabindex and its own disabled is unchanged', async () => {
    const { items } = await renderControl({}, [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid', props: { disabled: true } },
      { value: 'board', label: 'Board' },
    ]);
    const [list, grid, board] = items as [OptionHost, OptionHost, OptionHost];

    expect(grid).toHaveAttribute('aria-disabled', 'true');
    expect(grid).not.toHaveAttribute('tabindex');
    expect(grid.disabled).toBe(true);
    expect(list).toHaveAttribute('tabindex', '0');
    expect(board).toHaveAttribute('tabindex', '-1');
    expect(list).not.toHaveAttribute('aria-disabled');
  });

  it('AC-7.SG8 When the group is disabled, Then no option has tabindex, each is aria-disabled, the group is aria-disabled and the options keep their own disabled', async () => {
    const { root, items, setProps, waitForChanges } = await renderControl({ disabled: true });

    expect(part(root, 'group')).toHaveAttribute('aria-disabled', 'true');
    for (const item of items) {
      expect(item).toHaveAttribute('aria-disabled', 'true');
      expect(item).not.toHaveAttribute('tabindex');
      expect(item.disabled).toBe(false);
    }

    await setProps({ disabled: false });
    await waitForChanges();

    expect(part(root, 'group')).not.toHaveAttribute('aria-disabled');
    expect(tabindexes(items)).toEqual(['0', '-1', '-1']);
  });

  it('AC-7.SG9 When an icon-only option has an aria-label, Then it renders a start slot and no label text', async () => {
    const { items } = await renderControl({}, [
      { value: 'list', props: { 'aria-label': 'List' } },
      { value: 'grid', label: 'Grid' },
    ]);
    const [list] = items as [OptionHost];

    expect(list).toHaveAttribute('aria-label', 'List');
    expect(list.shadowRoot?.querySelector('[part="start"] slot[name="start"]')).not.toBeNull();
    expect(list.shadowRoot?.querySelector('[part="label"]')?.textContent?.trim()).toBe('');
  });

  it('AC-7.SG9 When an option has label List and an empty slot, Then the label part shows List', async () => {
    const { items } = await renderControl({}, [{ value: 'list', label: 'List' }]);

    expect(items[0]?.shadowRoot?.querySelector('[part="label"]')).toHaveTextContent('List');
    expect(items[0]?.shadowRoot?.querySelector('[part="content"]')).not.toBeNull();
  });

  it('AC-7.SG10 When orientation is diagonal and size is huge, Then the horizontal and medium classes apply', async () => {
    const { root } = await renderControl({ orientation: 'diagonal', size: 'huge' });

    expect(part(root, 'base')).toHaveClass('segmented-control--horizontal');
    expect(part(root, 'base')).toHaveClass('segmented-control--size-medium');
    expect(part(root, 'base')).not.toHaveClass('segmented-control--vertical');
  });

  it('AC-7.SG10 When orientation is vertical and size is small, Then those classes apply', async () => {
    const { root } = await renderControl({ orientation: 'vertical', size: 'small' });

    expect(part(root, 'base')).toHaveClass('segmented-control--vertical');
    expect(part(root, 'base')).toHaveClass('segmented-control--size-small');
  });

  it('AC-7.SG10 When hint and error are set, Then the group is described by both and invalid, and the error is polite', async () => {
    const { root } = await renderControl({ hint: 'Pick a view.', error: 'Required.' });
    const group = part(root, 'group');
    const hint = part(root, 'hint');
    const error = part(root, 'error');

    expect(group?.getAttribute('aria-describedby')).toContain(hint?.id ?? 'missing');
    expect(group?.getAttribute('aria-describedby')).toContain(error?.id ?? 'missing');
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(error).toHaveAttribute('aria-live', 'polite');
  });

  it('Extra check without an AC ID: When required, Then aria-required is on the radiogroup only, not on the multiple group', async () => {
    const single = await renderControl({ required: true });
    expect(part(single.root, 'group')).toHaveAttribute('aria-required', 'true');

    const multiple = await renderControl({ multiple: true, required: true });
    expect(part(multiple.root, 'group')).not.toHaveAttribute('aria-required');
  });

  it('Extra check without an AC ID: When there is no label, Then the group uses aria-label', async () => {
    const { root } = await renderControl({ label: undefined, 'aria-label': 'View' });

    expect(part(root, 'group')).toHaveAttribute('aria-label', 'View');
    expect(part(root, 'group')).not.toHaveAttribute('aria-labelledby');
  });
});
