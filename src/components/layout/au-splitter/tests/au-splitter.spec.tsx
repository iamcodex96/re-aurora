import { describe, expect, it, render } from '@stencil/vitest';

type SplitterHost = HTMLElement & {
  value: number;
  min: number;
  max: number;
  step: number;
  orientation: string;
  disabled: boolean;
};

async function renderSplitter(attributes = '') {
  expect(
    customElements.get('au-splitter'),
    'au-splitter must be a registered custom element',
  ).toBeDefined();
  const result = await render(
    `<au-splitter ${attributes}><div slot="start">Start</div><div slot="end">End</div></au-splitter>`,
  );
  await result.waitForChanges();
  const root = result.root as SplitterHost;
  const part = (name: string) => root.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  const separator = () => {
    const found = part('separator');
    if (!found) throw new Error('missing [part=separator]');
    return found;
  };
  return { ...result, root, part, separator };
}

/** Records `au-splitter-change` events reaching the host. */
function recordEvents(root: HTMLElement): CustomEvent[] {
  const events: CustomEvent[] = [];
  root.addEventListener('au-splitter-change', (event) => events.push(event as CustomEvent));
  return events;
}

const press = (target: HTMLElement, key: string): KeyboardEvent => {
  const event = new KeyboardEvent('keydown', {
    key,
    bubbles: true,
    composed: true,
    cancelable: true,
  });
  target.dispatchEvent(event);
  return event;
};

describe('Given a default au-splitter', () => {
  it('AC-7.SP1 When rendered, Then the separator carries the window splitter semantics', async () => {
    const { part, separator } = await renderSplitter();

    const bar = separator();
    expect(bar.getAttribute('role')).toBe('separator');
    expect(bar.getAttribute('tabindex')).toBe('0');
    expect(bar.getAttribute('aria-valuenow')).toBe('50');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-orientation')).toBe('vertical');
    expect(bar.getAttribute('aria-label')).toBe('Resize panes');
    const start = part('start');
    expect(start?.id).toBeTruthy();
    expect(bar.getAttribute('aria-controls')).toBe(start?.id);
    expect(part('base')).not.toBeNull();
    expect(part('end')).not.toBeNull();
  });

  it('AC-7.SP1 When orientation is vertical, Then the separator reports a horizontal bar', async () => {
    const { separator } = await renderSplitter('orientation="vertical"');

    expect(separator().getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('AC-7.SP1 When value, min, max and label are set, Then aria-valuenow is the rounded clamped value and the label is trimmed', async () => {
    const { separator } = await renderSplitter(
      'value="33.4" min="10" max="80" label="  Resize the editor  "',
    );

    expect(separator().getAttribute('aria-valuenow')).toBe('33');
    expect(separator().getAttribute('aria-valuemin')).toBe('10');
    expect(separator().getAttribute('aria-valuemax')).toBe('80');
    expect(separator().getAttribute('aria-label')).toBe('Resize the editor');
  });

  it('AC-7.SP1 When value is outside the bounds or label is blank, Then the value is clamped and the label falls back', async () => {
    const { separator } = await renderSplitter('value="150" max="90" label="   "');

    expect(separator().getAttribute('aria-valuenow')).toBe('90');
    expect(separator().getAttribute('aria-label')).toBe('Resize panes');
  });
});

describe('Given a focused separator', () => {
  it('AC-7.SP2 When ArrowRight is dispatched, Then value is 55, the key is prevented and one au-splitter-change is recorded', async () => {
    const { root, separator } = await renderSplitter();
    const events = recordEvents(root);

    const event = press(separator(), 'ArrowRight');

    expect(root.value).toBe(55);
    expect(event.defaultPrevented).toBe(true);
    expect(events).toHaveLength(1);
    expect(events[0]?.detail).toEqual({ value: 55 });
    expect(events[0]?.bubbles).toBe(true);
    expect(events[0]?.composed).toBe(true);
    expect(events[0]?.cancelable).toBe(false);
  });

  it('AC-7.SP2 When Enter is dispatched twice, Then value collapses to min and back, with two events', async () => {
    const { root, separator, waitForChanges } = await renderSplitter();
    const events = recordEvents(root);
    press(separator(), 'ArrowRight');

    press(separator(), 'Enter');
    await waitForChanges();
    expect(root.value).toBe(0);
    expect(separator().getAttribute('aria-valuenow')).toBe('0');

    press(separator(), 'Enter');
    await waitForChanges();
    expect(root.value).toBe(55);
    expect(events.map((event) => event.detail.value)).toEqual([55, 0, 55]);
  });

  it('AC-7.SP2 When the value is set from code, Then no event is recorded and the separator follows', async () => {
    const { root, separator, waitForChanges } = await renderSplitter();
    const events = recordEvents(root);

    root.value = 70;
    await waitForChanges();

    expect(events).toHaveLength(0);
    expect(separator().getAttribute('aria-valuenow')).toBe('70');
  });

  it('AC-7.SP2 When Home and End are dispatched, Then value is min and max, and a key that changes nothing records nothing', async () => {
    const { root, separator } = await renderSplitter('min="10" max="90"');
    const events = recordEvents(root);

    press(separator(), 'Home');
    press(separator(), 'Home');
    press(separator(), 'End');

    expect(root.value).toBe(90);
    expect(events.map((event) => event.detail.value)).toEqual([10, 90]);
  });

  it('AC-7.SP2 When a key is not a splitter key, or a modifier is held, Then nothing changes and the key is not prevented', async () => {
    const { root, separator } = await renderSplitter();
    const events = recordEvents(root);

    expect(press(separator(), 'a').defaultPrevented).toBe(false);
    expect(press(separator(), 'ArrowUp').defaultPrevented).toBe(false);
    const withControl = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      ctrlKey: true,
      bubbles: true,
      composed: true,
      cancelable: true,
    });
    separator().dispatchEvent(withControl);

    expect(withControl.defaultPrevented).toBe(false);
    expect(root.value).toBe(50);
    expect(events).toHaveLength(0);
  });

  it('AC-7.SP2 When a vertical splitter gets ArrowDown, Then value grows and ArrowRight is ignored', async () => {
    const { root, separator } = await renderSplitter('orientation="vertical"');

    press(separator(), 'ArrowRight');
    expect(root.value).toBe(50);
    press(separator(), 'ArrowDown');
    expect(root.value).toBe(55);
  });
});

describe('Given au-splitter bounds and the disabled state', () => {
  it('AC-7.SP3 When min is above max, Then the bounds are swapped', async () => {
    const { separator } = await renderSplitter('min="60" max="20"');

    expect(separator().getAttribute('aria-valuemin')).toBe('20');
    expect(separator().getAttribute('aria-valuemax')).toBe('60');
    expect(separator().getAttribute('aria-valuenow')).toBe('50');
  });

  it('AC-7.SP3 When disabled, Then the separator has no tabindex, aria-disabled and keys change nothing', async () => {
    const { root, separator } = await renderSplitter('disabled');
    const events = recordEvents(root);

    expect(separator().hasAttribute('tabindex')).toBe(false);
    expect(separator().getAttribute('aria-disabled')).toBe('true');
    press(separator(), 'ArrowRight');
    press(separator(), 'End');

    expect(root.value).toBe(50);
    expect(events).toHaveLength(0);
  });

  it('AC-7.SP3 When not disabled, Then there is no aria-disabled', async () => {
    const { separator } = await renderSplitter();

    expect(separator().hasAttribute('aria-disabled')).toBe(false);
  });
});
