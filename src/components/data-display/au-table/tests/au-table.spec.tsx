import { describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * happy-dom has no layout, so the scroller attributes, the sticky header and every style are e2e only
 * (`tests/e2e/table.spec.ts`). These specs assert the DOM: the shadow structure, `aria-sort`, props
 * and events. The mutation observer re-sync is awaited by one microtask plus `waitForChanges()`.
 */

type TableHost = HTMLElement & {
  sortKey: string | undefined;
  sortDirection: string;
  size: string;
  striped: boolean;
  stickyHeader: boolean;
  label: string | undefined;
};

/** The fixture FT (spec section 5): caption Runs, two sortable headers, a plain one and three rows. */
const ROWS = `<tr><th scope="row">Flux</th><td data-table-numeric>4.2</td><td>Fast</td></tr>
        <tr><th scope="row">Rx</th><td data-table-numeric>7.9</td><td>Steady</td></tr>
        <tr><th scope="row">Zone</th><td data-table-numeric>12.4</td><td>Slow</td></tr>`;

const tableMarkup = (notesAttributes = ''): string => `<table>
      <caption>Runs</caption>
      <thead>
        <tr>
          <th scope="col" data-table-sort="name"><button type="button">Name</button></th>
          <th scope="col" data-table-sort="ms"><button type="button">Time</button></th>
          <th scope="col" ${notesAttributes}>Notes</th>
        </tr>
      </thead>
      <tbody>
        ${ROWS}
      </tbody>
    </table>`;

const fixture = (hostAttributes = '', notesAttributes = ''): string =>
  `<au-table ${hostAttributes}>${tableMarkup(notesAttributes)}</au-table>`;

async function renderTable(markup: string) {
  expect(
    customElements.get('au-table'),
    'au-table must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as TableHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-table must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const header = (root: HTMLElement, key: string): HTMLElement =>
  root.querySelector(`th[data-table-sort="${key}"]`) as HTMLElement;

/** Waits for the mutation observer re-sync (one microtask in happy-dom) and the render that follows. */
const resync = async (waitForChanges: () => Promise<void>): Promise<void> => {
  await Promise.resolve();
  await waitForChanges();
};

/** An event built from the target's own document, as the browser would deliver it. */
function click(target: Element): Event {
  const EventConstructor = target.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  const event = new EventConstructor('click', { bubbles: true, composed: true, cancelable: true });
  target.dispatchEvent(event);
  return event;
}

const buttonOf = (root: HTMLElement, key: string): HTMLButtonElement =>
  header(root, key).querySelector('button') as HTMLButtonElement;

const attributeNames = (element: Element): string[] =>
  Array.from(element.attributes)
    .map((attribute) => attribute.name)
    .sort();

/** Every element of a subtree with its sorted attributes, so any added, moved or changed node shows. */
function serialize(elements: readonly Element[]): string {
  const lines: string[] = [];
  const visit = (node: Element, depth: number): void => {
    const attributes = Array.from(node.attributes)
      .map((attribute) => `${attribute.name}=${JSON.stringify(attribute.value)}`)
      .sort()
      .join(' ');
    lines.push(`${'  '.repeat(depth)}${node.localName} ${attributes}`.trimEnd());
    for (const child of Array.from(node.childNodes)) {
      if (child.nodeType === 1) visit(child as Element, depth + 1);
      else if (child.nodeType === 3 && (child.textContent ?? '').trim() !== '') {
        lines.push(
          `${'  '.repeat(depth + 1)}#text ${JSON.stringify((child.textContent ?? '').trim())}`,
        );
      }
    }
  };
  for (const element of elements) visit(element, 0);
  return lines.join('\n');
}

describe('Given au-table around a consumer-written table', () => {
  it('AC-9.TB1 When rendered, Then the shadow root is one div[part=scroller] around one default slot, with no tabindex, role or aria-label', async () => {
    const { root } = await renderTable(fixture());
    const shadowRoot = shadow(root);
    const content = Array.from(shadowRoot.children).filter((child) => child.localName !== 'style');
    expect(content).toHaveLength(1);
    const scroller = content[0] as HTMLElement;
    expect(scroller.localName).toBe('div');
    expect(scroller.getAttribute('part')).toBe('scroller');
    expect(scroller).not.toHaveAttribute('tabindex');
    expect(scroller).not.toHaveAttribute('role');
    expect(scroller).not.toHaveAttribute('aria-label');
    expect(scroller.children).toHaveLength(1);
    const slot = scroller.querySelector('slot') as HTMLSlotElement;
    expect(slot).not.toBeNull();
    expect(slot).not.toHaveAttribute('name');
  });

  it('AC-9.TB1 When rendered, Then the host reflects size and sort-direction and has no sort-key, sticky-header, striped or scrollable', async () => {
    const { root } = await renderTable(fixture());
    expect(root).toHaveAttribute('size', 'medium');
    expect(root).toHaveAttribute('sort-direction', 'ascending');
    for (const name of ['sort-key', 'sticky-header', 'striped', 'scrollable']) {
      expect(root).not.toHaveAttribute(name);
    }
  });

  it('AC-9.TB1 When rendered, Then no node of the table was added, moved or changed and no header has aria-sort', async () => {
    // A template is inert: its content is never upgraded, so it is the markup "before it was defined".
    const template = document.createElement('template');
    template.innerHTML = tableMarkup();
    const before = serialize(Array.from(template.content.children));

    const { root } = await renderTable(fixture());
    const table = root.querySelector('table') as HTMLElement;
    expect(table).not.toBeNull();
    expect(serialize([table])).toBe(before);
    expect(root.querySelectorAll('[aria-sort]')).toHaveLength(0);
    expect(attributeNames(header(root, 'ms'))).toEqual(['data-table-sort', 'scope']);
  });
});

describe('Given a sorted au-table', () => {
  it('AC-9.TB2 When sort-key and sort-direction are set, Then only the matching sortable header has aria-sort and a plain header is untouched', async () => {
    const { root } = await renderTable(
      fixture('sort-key="ms" sort-direction="descending"', 'aria-sort="other"'),
    );
    expect(header(root, 'ms')).toHaveAttribute('aria-sort', 'descending');
    expect(header(root, 'name')).not.toHaveAttribute('aria-sort');
    const notes = root.querySelectorAll('thead th')[2] as HTMLElement;
    expect(notes).toHaveAttribute('aria-sort', 'other');
  });

  it('AC-9.TB2 When the props are written from code, Then aria-sort follows, an unknown key marks nothing and the key is kept', async () => {
    const { root, waitForChanges } = await renderTable(
      fixture('sort-key="ms" sort-direction="descending"'),
    );
    root.sortKey = 'name';
    await waitForChanges();
    expect(header(root, 'name')).toHaveAttribute('aria-sort', 'descending');
    expect(header(root, 'ms')).not.toHaveAttribute('aria-sort');

    root.sortDirection = 'ascending';
    await waitForChanges();
    expect(header(root, 'name')).toHaveAttribute('aria-sort', 'ascending');

    root.sortKey = 'missing';
    await waitForChanges();
    expect(root.querySelectorAll('[aria-sort]')).toHaveLength(0);
    expect(root.sortKey).toBe('missing');

    root.sortKey = 'ms';
    await waitForChanges();
    expect(header(root, 'ms')).toHaveAttribute('aria-sort', 'ascending');
    root.sortKey = undefined;
    await waitForChanges();
    expect(root.querySelectorAll('[aria-sort]')).toHaveLength(0);
  });

  it('AC-9.TB5 When a consumer overwrites aria-sort on sortable headers, Then the next sync puts the component value back', async () => {
    const { root, waitForChanges } = await renderTable(fixture('sort-key="ms"'));
    header(root, 'ms').setAttribute('aria-sort', 'none');
    await resync(waitForChanges);
    expect(header(root, 'ms')).toHaveAttribute('aria-sort', 'ascending');

    header(root, 'name').setAttribute('aria-sort', 'ascending');
    await resync(waitForChanges);
    expect(header(root, 'name')).not.toHaveAttribute('aria-sort');
  });

  it('AC-9.TB5 When thead is replaced with equivalent markup, Then the new sorted header has aria-sort', async () => {
    const { root, waitForChanges } = await renderTable(fixture('sort-key="ms"'));
    const thead = root.querySelector('thead') as HTMLElement;
    const markup = thead.innerHTML;
    const oldHeader = header(root, 'ms');
    thead.innerHTML = markup;
    await resync(waitForChanges);
    expect(header(root, 'ms')).not.toBe(oldHeader);
    expect(header(root, 'ms')).toHaveAttribute('aria-sort', 'ascending');
  });

  it('AC-9.TB5 When a header key changes while sort-key stays, Then no header has aria-sort', async () => {
    const { root, waitForChanges } = await renderTable(fixture('sort-key="ms"'));
    header(root, 'ms').setAttribute('data-table-sort', 'time');
    await resync(waitForChanges);
    expect(root.querySelectorAll('[aria-sort]')).toHaveLength(0);
  });

  it('AC-9.TB5 When a new table replaces the slotted one, Then its sorted header gets aria-sort', async () => {
    const { root, waitForChanges } = await renderTable(fixture('sort-key="ms"'));
    (root.querySelector('table') as HTMLElement).remove();
    const holder = document.createElement('div');
    holder.innerHTML = tableMarkup();
    root.append(holder.firstElementChild as Element);
    await resync(waitForChanges);
    expect(header(root, 'ms')).toHaveAttribute('aria-sort', 'ascending');
  });
});

describe('Given a user activation of a sortable header', () => {
  it('AC-9.TB3 When the Time button is clicked, Then the state is final inside the listener and au-sort is dispatched once; rows are never touched', async () => {
    const { root, waitForChanges } = await renderTable(fixture());
    const rows = Array.from(root.querySelectorAll('tbody tr'));
    const seen: Array<{
      type: string;
      detail: unknown;
      bubbles: boolean;
      composed: boolean;
      cancelable: boolean;
      key: string | undefined;
      direction: string;
      ariaSort: string | null;
    }> = [];
    const listener = (event: Event): void => {
      seen.push({
        type: event.type,
        detail: (event as CustomEvent).detail,
        bubbles: event.bubbles,
        composed: event.composed,
        cancelable: event.cancelable,
        key: root.sortKey,
        direction: root.sortDirection,
        ariaSort: header(root, 'ms').getAttribute('aria-sort'),
      });
    };
    document.addEventListener('au-sort', listener);
    try {
      click(buttonOf(root, 'ms'));
      await waitForChanges();
      expect(seen).toHaveLength(1);
      expect(seen[0]).toMatchObject({
        detail: { key: 'ms', direction: 'ascending' },
        bubbles: true,
        composed: true,
        cancelable: false,
        key: 'ms',
        direction: 'ascending',
        ariaSort: 'ascending',
      });

      click(buttonOf(root, 'ms'));
      await waitForChanges();
      expect(seen).toHaveLength(2);
      expect(seen[1]?.detail).toEqual({ key: 'ms', direction: 'descending' });

      click(buttonOf(root, 'name'));
      await waitForChanges();
      expect(seen).toHaveLength(3);
      expect(seen[2]?.detail).toEqual({ key: 'name', direction: 'ascending' });
      expect(header(root, 'ms')).not.toHaveAttribute('aria-sort');
      expect(header(root, 'name')).toHaveAttribute('aria-sort', 'ascending');
    } finally {
      document.removeEventListener('au-sort', listener);
    }
    const after = Array.from(root.querySelectorAll('tbody tr'));
    expect(after).toHaveLength(rows.length);
    after.forEach((row, index) => expect(row).toBe(rows[index]));
  });

  it('AC-9.TB4 When the click is not on a sortable header button, Then there is no au-sort and the state is unchanged', async () => {
    const nested = `<table><thead><tr><th data-table-sort="x"><button type="button">X</button></th></tr></thead></table>`;
    const markup = fixture('sort-key="x"').replace('<td>Fast</td>', `<td>Fast${nested}</td>`);
    const { root, waitForChanges } = await renderTable(markup);
    const notes = root.querySelectorAll('thead th')[2] as HTMLElement;
    const stray = document.createElement('button');
    stray.type = 'button';
    stray.textContent = 'Extra';
    notes.append(stray);
    const nestedButton = root.querySelector('tbody th[data-table-sort="x"] button, td th button');
    expect(nestedButton, 'the nested header button must exist').not.toBeNull();

    const recorded: Event[] = [];
    const listener = (event: Event): void => {
      recorded.push(event);
    };
    document.addEventListener('au-sort', listener);
    const vetoed = buttonOf(root, 'ms');
    vetoed.addEventListener('click', (event) => event.preventDefault());
    try {
      click(header(root, 'ms')); // (a) the th itself
      click(stray); // (b) a button in a plain header
      click(nestedButton as Element); // (c) a nested table's header button
      click(vetoed); // (d) a consumer veto
      await waitForChanges();
    } finally {
      document.removeEventListener('au-sort', listener);
    }
    expect(recorded).toHaveLength(0);
    expect(root.sortKey).toBe('x');
    expect(root.sortDirection).toBe('ascending');
    expect(root.querySelector('td th[data-table-sort="x"]')).not.toHaveAttribute('aria-sort');
    expect(header(root, 'ms')).not.toHaveAttribute('aria-sort');

    // The listener works: a real header button does record one event, so the zero above is meaningful.
    document.addEventListener('au-sort', listener);
    try {
      click(buttonOf(root, 'name'));
      await waitForChanges();
    } finally {
      document.removeEventListener('au-sort', listener);
    }
    expect(recorded).toHaveLength(1);
  });

  it('AC-9.TB6 When the props change from code, Then no event is dispatched; two user clicks dispatch only two au-sort', async () => {
    const { root, waitForChanges } = await renderTable(fixture());
    const spy = vi.spyOn(root, 'dispatchEvent');
    root.sortKey = 'ms';
    root.sortDirection = 'descending';
    root.size = 'small';
    root.striped = true;
    root.stickyHeader = true;
    root.label = 'Résultats';
    await waitForChanges();
    expect(spy).not.toHaveBeenCalled();

    click(buttonOf(root, 'name'));
    click(buttonOf(root, 'name'));
    await waitForChanges();
    // happy-dom routes a bubbling event back through the host more than once, so events are counted
    // by identity, and the native clicks that bubble from the buttons are left out.
    const dispatched = new Set(spy.mock.calls.map((call) => call[0] as Event));
    expect(
      Array.from(dispatched, (event) => event.type).filter((type) => type !== 'click'),
    ).toEqual(['au-sort', 'au-sort']);
    spy.mockRestore();
  });
});
