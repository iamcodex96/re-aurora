import { describe, expect, it } from '@stencil/vitest';
import { readSelectOptions } from '../internal/read-select-options';

function hostWith(markup: string): HTMLElement {
  const host = document.createElement('div');
  host.innerHTML = markup;
  return host;
}

describe('Given readSelectOptions', () => {
  // These checks have no acceptance-criterion ID: they pin the private reader the AC-2.S* specs rely on.
  it('Extra check without an AC ID: When an option has no value attribute, Then the value is its text with whitespace collapsed', () => {
    const [option] = readSelectOptions(hostWith('<option>\n  New   York \n</option>'));

    expect(option).toEqual({
      kind: 'option',
      value: 'New York',
      label: 'New York',
      disabled: false,
      defaultSelected: false,
    });
  });

  it('Extra check without an AC ID: When an option has value, label, disabled and selected attributes, Then they are read', () => {
    const [option] = readSelectOptions(
      hostWith('<option value="de" label="DE" disabled selected>Germany</option>'),
    );

    expect(option).toEqual({
      kind: 'option',
      value: 'de',
      label: 'DE',
      disabled: true,
      defaultSelected: true,
    });
  });

  it('Extra check without an AC ID: When the value attribute is empty, Then the value stays empty', () => {
    const [option] = readSelectOptions(hostWith('<option value="">Choose…</option>'));

    expect(option).toMatchObject({ value: '', label: 'Choose…' });
  });

  it('Extra check without an AC ID: When an optgroup has options, Then they are nested and a disabled group is read', () => {
    const [group] = readSelectOptions(
      hostWith('<optgroup label="Other" disabled><option>Italy</option></optgroup>'),
    );

    expect(group).toMatchObject({ kind: 'optgroup', label: 'Other', disabled: true });
    expect(group?.kind === 'optgroup' ? group.options.map((option) => option.value) : []).toEqual([
      'Italy',
    ]);
  });

  it('Extra check without an AC ID: When other children are present, Then they and nested groups are ignored', () => {
    // The HTML parser cannot nest an optgroup in an optgroup, so build that case with the DOM API.
    const host = hostWith(
      '<span>x</span><option value="a">A</option><div><option value="hidden">H</option></div><optgroup label="G"><option value="b">B</option></optgroup>',
    );
    host.querySelector('optgroup')?.append(document.createElement('optgroup'));

    const nodes = readSelectOptions(host);

    expect(nodes.map((node) => node.kind)).toEqual(['option', 'optgroup']);
    const group = nodes[1];
    expect(group?.kind === 'optgroup' ? group.options.map((option) => option.value) : []).toEqual([
      'b',
    ]);
  });
});
