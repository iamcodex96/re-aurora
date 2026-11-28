import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  announcerHost,
  announcerText,
  recordAnnouncements,
} from '../../../../../tests/helpers/live-announcer';
import { disposeAnnouncer } from '../../../../shared/live-announcer';
import { ANNOUNCE_GAP, ANNOUNCE_SETTLE } from '../../../../shared/live-announcer/announce-timing';

/**
 * Spec: docs/specs/phase5-step9-stat.md, section 5. Warnings are cached per document and the
 * document is shared by the whole file, so this file has no warning-count criterion (those are in
 * `au-stat.warnings.spec.tsx`) and `console.warn` is silenced.
 */

type StatHost = HTMLElement & {
  label: string;
  value: string | number;
  unit: string;
  delta: string;
  trend?: string | undefined;
  intent: string;
  live: string;
  size: string;
  upLabel: string;
  downLabel: string;
  flatLabel: string;
  emptyLabel: string;
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const stat of Array.from(document.querySelectorAll('au-stat'))) stat.remove();
});

async function renderStat(markup: string) {
  expect(
    customElements.get('au-stat'),
    'au-stat must be a registered custom element',
  ).toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as StatHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-stat must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const part = (root: HTMLElement, name: string): HTMLElement | null =>
  shadow(root).querySelector<HTMLElement>(`[part="${name}"]`);

const required = (root: HTMLElement, name: string): HTMLElement => {
  const found = part(root, name);
  expect(found, `[part="${name}"] must exist`).not.toBeNull();
  return found as HTMLElement;
};

/** The child nodes of an element, as `tag[part]` for an element and `Text(' ')` for a text node. */
const describeChildren = (element: Element): string[] =>
  Array.from(element.childNodes).map((node) =>
    node.nodeType === 3
      ? `Text(${JSON.stringify(node.textContent)})`
      : `${(node as Element).localName}[${(node as Element).getAttribute('part') ?? ''}]`,
  );

/** `slotchange` as the browser fires it, built from the document's own constructor. */
function fireSlotchange(root: HTMLElement, name: string): void {
  const slot = shadow(root).querySelector(`slot[name="${name}"]`) as HTMLElement;
  expect(slot, `slot[name="${name}"] must exist`).toBeTruthy();
  const EventConstructor = slot.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  slot.dispatchEvent(new EventConstructor('slotchange', { bubbles: true }));
}

describe('Given au-stat structure (ST-D1, D3)', () => {
  it('AC-9.ST1 When it renders label, value and unit, Then it is one description list with no role or ARIA on the host', async () => {
    const { root } = await renderStat(
      '<au-stat label="Frame time" value="16.7" unit="ms"></au-stat>',
    );

    expect(root).not.toHaveAttribute('role');
    expect(root.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);
    expect(root).toHaveAttribute('size', 'medium');
    expect(root).toHaveAttribute('intent', 'neutral');
    expect(root).toHaveAttribute('live', 'off');
    expect(root).not.toHaveAttribute('trend');

    const lists = shadow(root).querySelectorAll('dl');
    expect(lists).toHaveLength(1);
    const base = lists[0] as HTMLElement;
    expect(base.getAttribute('part')).toBe('base');
    const group = base.querySelector(':scope > div[part="group"]');
    expect(group).not.toBeNull();
    const label = group?.querySelector(':scope > dt[part="label"]');
    expect(label?.textContent).toBe('Frame time');
    const value = group?.querySelector(':scope > dd[part="value"]');
    expect(value).not.toBeNull();
    expect(required(root, 'number').textContent).toBe('16.7');
    expect(required(root, 'unit').textContent).toBe('ms');
    expect(value?.textContent).toBe('16.7 ms');

    expect(part(root, 'delta')).toBeNull();
    expect(part(root, 'description')).toBeNull();
    for (const element of Array.from(shadow(root).querySelectorAll('*'))) {
      expect(element.hasAttribute('aria-live')).toBe(false);
      expect(['status', 'alert']).not.toContain(element.getAttribute('role'));
    }
  });

  it('AC-9.ST1 When the unit is blank, Then no unit part and no separating space are rendered', async () => {
    const { root } = await renderStat(
      '<au-stat label="Frame time" value="16.7" unit="  "></au-stat>',
    );
    expect(part(root, 'unit')).toBeNull();
    expect(required(root, 'value').textContent).toBe('16.7');
  });
});

describe('Given au-stat delta and trend (ST-D4, D5, D6)', () => {
  it('AC-9.ST2 When delta and trend are set, Then the delta row is icon, direction word, one space, then the delta text', async () => {
    const { root } = await renderStat(
      '<au-stat label="Frame time" value="16.7" delta="+3 %" trend="up"></au-stat>',
    );
    const delta = required(root, 'delta');
    expect(delta.localName).toBe('dd');
    expect(describeChildren(delta)).toEqual([
      'au-icon[trend-icon]',
      'span[trend-label]',
      'Text(" ")',
      'span[delta-text]',
    ]);
    const icon = required(root, 'trend-icon') as HTMLElement & { decorative?: boolean };
    expect(icon).toHaveAttribute('icon', 'trending-up');
    expect(icon.decorative).toBe(true);
    expect(required(root, 'trend-label').textContent).toBe('Up');
    expect(required(root, 'delta-text').textContent).toBe('+3 %');
  });

  it('AC-9.ST2 When trend is down or flat, Then the icon and the word follow the direction', async () => {
    const down = await renderStat(
      '<au-stat label="A" value="1" delta="-1" trend="down"></au-stat>',
    );
    expect(required(down.root, 'trend-icon').getAttribute('icon')).toBe('trending-down');
    expect(required(down.root, 'trend-label').textContent).toBe('Down');
    const flat = await renderStat('<au-stat label="A" value="1" delta="0" trend="flat"></au-stat>');
    expect(required(flat.root, 'trend-icon').getAttribute('icon')).toBe('minus');
    expect(required(flat.root, 'trend-label').textContent).toBe('Unchanged');
  });

  it('AC-9.ST2 When a direction label is localized or blank, Then the word is the label or the default', async () => {
    const french = await renderStat(
      '<au-stat label="A" value="1" delta="-1" trend="down" down-label="Baisse"></au-stat>',
    );
    expect(required(french.root, 'trend-label').textContent).toBe('Baisse');
    const blank = await renderStat(
      '<au-stat label="A" value="1" delta="-1" trend="down" down-label="  "></au-stat>',
    );
    expect(required(blank.root, 'trend-label').textContent).toBe('Down');
  });

  it('AC-9.ST2 When delta is set without trend, Then there is no icon and no direction word', async () => {
    const { root } = await renderStat('<au-stat label="A" value="1" delta="+1"></au-stat>');
    expect(required(root, 'delta-text').textContent).toBe('+1');
    expect(part(root, 'trend-icon')).toBeNull();
    expect(part(root, 'trend-label')).toBeNull();
  });

  it('AC-9.ST2 When trend is set without delta, Then there is an icon and a word and no delta text', async () => {
    const { root } = await renderStat('<au-stat label="A" value="1" trend="up"></au-stat>');
    expect(required(root, 'trend-icon')).toBeTruthy();
    expect(required(root, 'trend-label').textContent).toBe('Up');
    expect(part(root, 'delta-text')).toBeNull();
  });

  it('AC-9.ST2 When only intent is set, Then there is no delta row', async () => {
    const { root } = await renderStat('<au-stat label="A" value="1" intent="danger"></au-stat>');
    expect(part(root, 'delta')).toBeNull();
  });

  it('AC-9.ST3 When intent and trend disagree, Then the icon follows the trend and the class follows the intent', async () => {
    const good = await renderStat(
      '<au-stat label="A" value="1" delta="-3" intent="success" trend="down"></au-stat>',
    );
    expect(required(good.root, 'trend-icon').getAttribute('icon')).toBe('trending-down');
    expect(required(good.root, 'base')).toHaveClass('stat--intent-success');
    const bad = await renderStat(
      '<au-stat label="A" value="1" delta="+3" intent="danger" trend="up"></au-stat>',
    );
    expect(required(bad.root, 'trend-icon').getAttribute('icon')).toBe('trending-up');
    expect(required(bad.root, 'base')).toHaveClass('stat--intent-danger');
  });
});

describe('Given au-stat empty value (ST-D3)', () => {
  it('AC-9.ST4 When value is blank, Then an aria-hidden dash is followed by a visually hidden empty label', async () => {
    for (const markup of [
      '<au-stat label="A" value=""></au-stat>',
      '<au-stat label="A" value="   "></au-stat>',
      '<au-stat label="A"></au-stat>',
    ]) {
      const { root } = await renderStat(markup);
      const number = required(root, 'number');
      expect(number).toHaveAttribute('aria-hidden', 'true');
      expect(number.textContent).toBe('—');
      const hidden = number.nextElementSibling as HTMLElement;
      expect(hidden).toHaveClass('stat__visually-hidden');
      expect(hidden.textContent).toBe('No data');
    }
  });

  it('AC-9.ST4 When empty-label is set, Then the hidden text is that label', async () => {
    const { root } = await renderStat(
      '<au-stat label="A" value="" empty-label="Aucune donnée"></au-stat>',
    );
    expect(required(root, 'number').nextElementSibling?.textContent).toBe('Aucune donnée');
  });

  it('AC-9.ST4 When value is the number 0, Then it is a value, not the empty state', async () => {
    const { root, waitForChanges } = await renderStat('<au-stat label="A"></au-stat>');
    root.value = 0;
    await waitForChanges();
    const number = required(root, 'number');
    expect(number.textContent).toBe('0');
    expect(number).not.toHaveAttribute('aria-hidden');
  });
});

describe('Given au-stat slots (ST-D11, D12)', () => {
  it('AC-9.ST5 When the description slot has content, Then dd[part=description] holds the slot and it goes when the content does', async () => {
    const { root, waitForChanges } = await renderStat(
      '<au-stat label="A" value="1"><span slot="description">vs previous run</span></au-stat>',
    );
    const description = required(root, 'description');
    expect(description.localName).toBe('dd');
    expect(description.querySelector('slot[name="description"]')).not.toBeNull();

    root.querySelector('[slot="description"]')?.remove();
    fireSlotchange(root, 'description');
    await waitForChanges();
    expect(part(root, 'description')).toBeNull();

    const added = root.ownerDocument.createElement('span');
    added.setAttribute('slot', 'description');
    added.textContent = 'median of 30';
    root.append(added);
    fireSlotchange(root, 'description');
    await waitForChanges();
    expect(required(root, 'description').querySelector('slot[name="description"]')).not.toBeNull();
  });

  it('AC-9.ST5 When only whitespace is inside the host, Then there is no description row', async () => {
    const { root } = await renderStat('<au-stat label="A" value="1">   \n  </au-stat>');
    expect(part(root, 'description')).toBeNull();
  });

  it('AC-9.ST5 When the start slot is used, Then it is inside dt[part=label] before its text', async () => {
    const { root } = await renderStat('<au-stat label="Frame time" value="1"></au-stat>');
    const label = required(root, 'label');
    const start = label.querySelector('[part="start"]') as HTMLElement;
    expect(start).not.toBeNull();
    expect(start.querySelector('slot[name="start"]')).not.toBeNull();
    expect(label.firstChild).toBe(start);
    expect(label.textContent).toBe('Frame time');
  });
});

/** Only these timer APIs are faked: faking more makes Stencil's own scheduling hang (docs/TESTING.md). */
const FAKE_TIMERS: { toFake: Array<'setTimeout' | 'clearTimeout' | 'Date'> } = {
  toFake: ['setTimeout', 'clearTimeout', 'Date'],
};

/** Long enough for the settle delay, the gap and the announcer's write interval. */
const PAST_DELAYS = ANNOUNCE_SETTLE + ANNOUNCE_GAP + 600;

describe('Given au-stat live announcements (ST-D8, D9, D10)', () => {
  const originalGetClientRects = Element.prototype.getClientRects;
  let rendered = true;

  beforeEach(() => {
    rendered = true;
    Element.prototype.getClientRects = function getClientRects() {
      return (rendered ? [{}] : []) as unknown as DOMRectList;
    };
    vi.useFakeTimers(FAKE_TIMERS);
  });

  afterEach(() => {
    Element.prototype.getClientRects = originalGetClientRects;
    vi.useRealTimers();
    disposeAnnouncer(document);
  });

  /** Renders under fake timers (installed in `beforeEach`), then lets the load settle. */
  async function renderLive(markup: string) {
    const result = await renderStat(markup);
    await vi.advanceTimersByTimeAsync(PAST_DELAYS);
    return result;
  }

  async function change(waitForChanges: () => Promise<void>, apply: () => void): Promise<void> {
    apply();
    await waitForChanges();
    await vi.advanceTimersByTimeAsync(PAST_DELAYS);
  }

  const polite = (): string | undefined => announcerText(document, 'polite');

  it('AC-9.ST6 When a live stat loads, Then nothing is announced; a change then announces the composed text', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="Frame time" value="16.7" unit="ms"></au-stat>',
    );
    expect(announcerHost(document)).toBeNull();

    await change(waitForChanges, () => {
      root.value = '18.2';
    });
    expect(polite()).toBe('Frame time, 18.2 ms');

    await change(waitForChanges, () => {
      root.delta = '+9 %';
      root.trend = 'up';
    });
    expect(polite()).toBe('Frame time, 18.2 ms, Up +9 %');
  });

  it('AC-9.ST7 When value changes several times in one task, Then the region is written once, with the last value', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="Frame time" value="0" unit="ms"></au-stat>',
    );
    const recorder = recordAnnouncements(document);
    await change(waitForChanges, () => {
      root.value = '1';
      root.value = '2';
      root.value = '3';
    });
    expect(recorder.records.map(({ text }) => text)).toEqual(['Frame time, 3 ms']);

    await change(waitForChanges, () => {
      root.value = '3';
    });
    expect(recorder.records).toHaveLength(1);

    await change(waitForChanges, () => {
      root.unit = 'fps';
    });
    expect(recorder.records.map(({ text }) => text)).toEqual([
      'Frame time, 3 ms',
      'Frame time, 3 fps',
    ]);
    recorder.stop();
  });

  it('AC-9.ST8 When live is off, Then no announcer is created; switching live on re-baselines and the next change is announced', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat label="Frame time" value="1"></au-stat>',
    );
    await change(waitForChanges, () => {
      root.value = '2';
      root.value = '3';
    });
    await change(waitForChanges, () => {
      root.value = '4';
    });
    expect(announcerHost(document)).toBeNull();

    await change(waitForChanges, () => {
      root.live = 'polite';
    });
    expect(announcerHost(document)).toBeNull();

    await change(waitForChanges, () => {
      root.value = '5';
    });
    expect(polite()).toBe('Frame time, 5');
  });

  it('AC-9.ST8 When live goes off or the host is removed while a text is pending, Then that text is never written', async () => {
    const off = await renderLive('<au-stat live="polite" label="A" value="1"></au-stat>');
    const recorder = recordAnnouncements(document);
    off.root.value = '2';
    await off.waitForChanges();
    off.root.live = 'off';
    await off.waitForChanges();
    await vi.advanceTimersByTimeAsync(PAST_DELAYS);
    expect(recorder.records).toEqual([]);

    const removed = await renderLive('<au-stat live="polite" label="B" value="1"></au-stat>');
    removed.root.value = '2';
    await removed.waitForChanges();
    removed.root.remove();
    await vi.advanceTimersByTimeAsync(PAST_DELAYS);
    expect(recorder.records).toEqual([]);
    recorder.stop();
  });

  it('AC-9.ST9 When the host is hidden, Then a change is silent and becomes the baseline, and a later change is announced', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="Frame time" value="1"></au-stat>',
    );
    rendered = false;
    await change(waitForChanges, () => {
      root.value = '5';
    });
    expect(announcerHost(document)).toBeNull();

    rendered = true;
    await change(waitForChanges, () => {
      root.value = '6';
    });
    expect(polite()).toBe('Frame time, 6');
  });

  it('AC-9.ST9 When the host is shown and the value is still the one it changed to while hidden, Then nothing is announced', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="Frame time" value="1"></au-stat>',
    );
    rendered = false;
    await change(waitForChanges, () => {
      root.value = '5';
    });
    rendered = true;
    await change(waitForChanges, () => {
      root.value = '5';
    });
    expect(announcerHost(document)).toBeNull();
  });

  it('AC-9.ST10 When properties change from code, Then the host dispatches no event', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="A" value="1"></au-stat>',
    );
    const dispatch = vi.spyOn(root, 'dispatchEvent');
    await change(waitForChanges, () => {
      root.label = 'B';
      root.value = 2;
      root.unit = 'ms';
      root.delta = '+1';
      root.trend = 'up';
      root.intent = 'success';
      root.size = 'large';
      root.live = 'off';
      root.live = 'polite';
      root.upLabel = 'Hausse';
    });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('AC-9.ST10 When only the slotted description changes, Then nothing is announced', async () => {
    const { root, waitForChanges } = await renderLive(
      '<au-stat live="polite" label="A" value="1"><span slot="description">first</span></au-stat>',
    );
    await change(waitForChanges, () => {
      const slotted = root.querySelector('[slot="description"]') as HTMLElement;
      slotted.textContent = 'second';
    });
    expect(announcerHost(document)).toBeNull();
  });
});
