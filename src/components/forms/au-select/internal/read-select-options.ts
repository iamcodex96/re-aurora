/** An `<option>` read from the host's light DOM. */
export interface SelectOptionDescriptor {
  kind: 'option';
  value: string;
  label: string;
  disabled: boolean;
  /** The `selected` attribute, as `HTMLOptionElement.defaultSelected`. */
  defaultSelected: boolean;
}

/** An `<optgroup>` read from the host's light DOM, with its direct `<option>` children. */
export interface SelectOptgroupDescriptor {
  kind: 'optgroup';
  label: string;
  disabled: boolean;
  options: SelectOptionDescriptor[];
}

export type SelectOptionNode = SelectOptionDescriptor | SelectOptgroupDescriptor;

/** Native text of an option: whitespace stripped and collapsed. */
const collapsedText = (element: Element): string =>
  (element.textContent ?? '').replace(/\s+/g, ' ').trim();

function readOption(element: Element): SelectOptionDescriptor {
  const text = collapsedText(element);
  return {
    kind: 'option',
    value: element.hasAttribute('value') ? (element.getAttribute('value') ?? '') : text,
    label: element.getAttribute('label') || text,
    disabled: element.hasAttribute('disabled'),
    defaultSelected: element.hasAttribute('selected'),
  };
}

/**
 * Reads the declarative options of an `au-select` host: its direct `<option>` and `<optgroup>`
 * children, and the direct `<option>` children of each `<optgroup>`. Anything else is ignored.
 * Pure: it reads the DOM and returns plain descriptors.
 */
export function readSelectOptions(host: Element): SelectOptionNode[] {
  const nodes: SelectOptionNode[] = [];
  for (const child of Array.from(host.children)) {
    if (child.localName === 'option') {
      nodes.push(readOption(child));
    } else if (child.localName === 'optgroup') {
      nodes.push({
        kind: 'optgroup',
        label: child.getAttribute('label') ?? '',
        disabled: child.hasAttribute('disabled'),
        options: Array.from(child.children)
          .filter((option) => option.localName === 'option')
          .map(readOption),
      });
    }
  }
  return nodes;
}

/**
 * The options in document order, with `<optgroup>` options flattened in. An option inside a
 * disabled `<optgroup>` is reported disabled, as natively.
 */
export function flattenSelectOptions(nodes: SelectOptionNode[]): SelectOptionDescriptor[] {
  return nodes.flatMap((node) =>
    node.kind === 'optgroup'
      ? node.options.map((option) => ({ ...option, disabled: option.disabled || node.disabled }))
      : [node],
  );
}
