import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';

/**
 * Spec: docs/specs/phase5-step9-kbd.md, section 5. Warnings are cached per document and the
 * document is shared by the whole file, so the warning-count criterion is in
 * `au-kbd.warnings.spec.tsx` and `console.warn` is silenced here. Specs always set `platform`,
 * except AC-9.KB8, which stubs `navigator`.
 */

type KbdHost = HTMLElement & {
  keys: string;
  platform: string;
  keyNames?: Record<string, string> | undefined;
};

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  for (const kbd of Array.from(document.querySelectorAll('au-kbd'))) kbd.remove();
});

async function renderKbd(markup: string) {
  expect(customElements.get('au-kbd'), 'au-kbd must be a registered custom element').toBeDefined();
  const result = await render(markup);
  await result.waitForChanges();
  return { ...result, root: result.root as KbdHost };
}

const shadow = (root: HTMLElement): ShadowRoot => {
  expect(root.shadowRoot, 'au-kbd must render a shadow root').toBeTruthy();
  return root.shadowRoot as ShadowRoot;
};

const baseOf = (root: HTMLElement): HTMLElement => {
  const bases = shadow(root).querySelectorAll('kbd[part="base"]');
  expect(bases, 'exactly one kbd[part=base]').toHaveLength(1);
  return bases[0] as HTMLElement;
};

const keysOf = (root: HTMLElement): HTMLElement[] =>
  Array.from(baseOf(root).querySelectorAll<HTMLElement>(':scope > kbd[part="key"]'));

const glyphOf = (key: HTMLElement): HTMLElement | null =>
  key.querySelector<HTMLElement>(':scope > [part="glyph"]');

const nameOf = (key: HTMLElement): HTMLElement | null =>
  key.querySelector<HTMLElement>(':scope > .kbd__name');

/** The child nodes of an element, as `tag[part]` for an element and `Text(' ')` for a text node. */
const describeChildren = (element: Element): string[] =>
  Array.from(element.childNodes).map((node) =>
    node.nodeType === 3
      ? `Text(${JSON.stringify(node.textContent)})`
      : `${(node as Element).localName}[${(node as Element).getAttribute('part') ?? ''}]`,
  );

/** `slotchange` as the browser fires it, built from the document's own constructor. */
function fireSlotchange(root: HTMLElement): void {
  const slot = shadow(root).querySelector('slot') as HTMLElement;
  expect(slot, 'a default slot must exist').toBeTruthy();
  const EventConstructor = slot.ownerDocument.createEvent('Event').constructor as {
    new (eventType: string, eventInitDict?: EventInit): Event;
  };
  slot.dispatchEvent(new EventConstructor('slotchange', { bubbles: true }));
}

describe('Given au-kbd structure on Apple (KD-D5, D6, D7, D8)', () => {
  it('AC-9.KB1 When keys="Mod+K" on apple renders, Then the host has no role or aria attribute and the base holds two keys, no separator and one space between them', async () => {
    const { root } = await renderKbd('<au-kbd keys="Mod+K" platform="apple"></au-kbd>');

    expect(root).not.toHaveAttribute('role');
    expect(root.getAttributeNames().filter((name) => name.startsWith('aria-'))).toEqual([]);

    const base = baseOf(root);
    expect(base.children).toHaveLength(2);
    expect(base.querySelector('[part="separator"]')).toBeNull();
    const keys = keysOf(root);
    expect(keys).toHaveLength(2);
    expect(describeChildren(base)).toEqual(['kbd[key]', 'Text(" ")', 'kbd[key]']);

    const [first, second] = keys as [HTMLElement, HTMLElement];
    const glyph = glyphOf(first);
    expect(glyph?.textContent).toBe('⌘');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(nameOf(first)?.textContent).toBe('Command');
    expect(second.textContent).toBe('K');
    expect(second.children).toHaveLength(0);
  });
});

describe('Given au-kbd structure elsewhere (KD-D5, D6, D7)', () => {
  it('AC-9.KB2 When keys="Mod+Shift+P" on other renders, Then keys, spaces and silent separators alternate and only Ctrl has a hidden name', async () => {
    const { root } = await renderKbd('<au-kbd keys="Mod+Shift+P" platform="other"></au-kbd>');
    const base = baseOf(root);
    expect(describeChildren(base)).toEqual([
      'kbd[key]',
      'Text(" ")',
      'span[separator]',
      'Text(" ")',
      'kbd[key]',
      'Text(" ")',
      'span[separator]',
      'Text(" ")',
      'kbd[key]',
    ]);
    for (const separator of Array.from(base.querySelectorAll('[part="separator"]'))) {
      expect(separator).toHaveAttribute('aria-hidden', 'true');
      expect(separator.textContent).toBe('+');
    }
    const [ctrl, shift, p] = keysOf(root) as [HTMLElement, HTMLElement, HTMLElement];
    expect(glyphOf(ctrl)?.textContent).toBe('Ctrl');
    expect(nameOf(ctrl)?.textContent).toBe('Control');
    expect(shift.textContent).toBe('Shift');
    expect(nameOf(shift)).toBeNull();
    expect(p.textContent).toBe('P');
    expect(nameOf(p)).toBeNull();
  });

  it('AC-9.KB2 When the platform is apple or other, Then the base class follows the resolved platform', async () => {
    const apple = await renderKbd('<au-kbd keys="K" platform="apple"></au-kbd>');
    expect(baseOf(apple.root)).toHaveClass('kbd--apple');
    const other = await renderKbd('<au-kbd keys="K" platform="other"></au-kbd>');
    expect(baseOf(other.root)).toHaveClass('kbd--other');
  });
});

describe('Given au-kbd special keys (KD-D4)', () => {
  it('AC-9.KB3 When keys="Escape" on other renders, Then the key shows Esc and reads Escape', async () => {
    const { root } = await renderKbd('<au-kbd keys="Escape" platform="other"></au-kbd>');
    const [key] = keysOf(root) as [HTMLElement];
    expect(keysOf(root)).toHaveLength(1);
    expect(glyphOf(key)?.textContent).toBe('Esc');
    expect(nameOf(key)?.textContent).toBe('Escape');
  });

  it('AC-9.KB3 When keys="Alt+ArrowUp" on apple renders, Then the glyphs are option and up arrow and the names are spelled out', async () => {
    const { root } = await renderKbd('<au-kbd keys="Alt+ArrowUp" platform="apple"></au-kbd>');
    const [alt, up] = keysOf(root) as [HTMLElement, HTMLElement];
    expect([glyphOf(alt)?.textContent, nameOf(alt)?.textContent]).toEqual(['⌥', 'Option']);
    expect([glyphOf(up)?.textContent, nameOf(up)?.textContent]).toEqual(['↑', 'Up Arrow']);
  });

  it('AC-9.KB3 When keys="Ctrl++" on other renders, Then there are two keys, Ctrl and the plus key, and one separator between them', async () => {
    const { root } = await renderKbd('<au-kbd keys="Ctrl++" platform="other"></au-kbd>');
    const [ctrl, plus] = keysOf(root) as [HTMLElement, HTMLElement];
    expect(keysOf(root)).toHaveLength(2);
    expect(glyphOf(ctrl)?.textContent).toBe('Ctrl');
    expect(glyphOf(plus)?.textContent).toBe('+');
    expect(nameOf(plus)?.textContent).toBe('Plus');
    expect(baseOf(root).querySelectorAll('[part="separator"]')).toHaveLength(1);
  });
});

describe('Given au-kbd property changes (KD-D2, D3)', () => {
  it('AC-9.KB4 When platform changes from apple to other, Then key 1 shows Ctrl / Control and a separator appears', async () => {
    const { root, waitForChanges } = await renderKbd(
      '<au-kbd keys="Mod+K" platform="apple"></au-kbd>',
    );
    expect(baseOf(root).querySelector('[part="separator"]')).toBeNull();
    root.platform = 'other';
    await waitForChanges();
    const [first] = keysOf(root) as [HTMLElement];
    expect(glyphOf(first)?.textContent).toBe('Ctrl');
    expect(nameOf(first)?.textContent).toBe('Control');
    expect(baseOf(root).querySelectorAll('[part="separator"]')).toHaveLength(1);
  });

  it('AC-9.KB4 When keys changes to Shift+Tab, Then the keys re-render', async () => {
    const { root, waitForChanges } = await renderKbd(
      '<au-kbd keys="Mod+K" platform="other"></au-kbd>',
    );
    root.keys = 'Shift+Tab';
    await waitForChanges();
    expect(keysOf(root).map((key) => key.textContent)).toEqual(['Shift', 'Tab']);
  });
});

describe('Given au-kbd slot fallback and the empty state (KD-D1, D13)', () => {
  it('AC-9.KB5 When keys is blank and text is slotted, Then the base holds one key with a default slot and no hidden name', async () => {
    const { root } = await renderKbd('<au-kbd platform="other">Fn</au-kbd>');
    const keys = keysOf(root);
    expect(keys).toHaveLength(1);
    expect(baseOf(root).children).toHaveLength(1);
    expect(keys[0]?.querySelector(':scope > slot:not([name])')).not.toBeNull();
    expect(shadow(root).querySelector('.kbd__name')).toBeNull();
    expect(root).not.toHaveAttribute('empty');
  });

  it('AC-9.KB5 When keys="K" is set with slotted text, Then no slot is rendered and the key reads K', async () => {
    const { root } = await renderKbd('<au-kbd keys="K" platform="other">Fn</au-kbd>');
    expect(shadow(root).querySelector('slot')).toBeNull();
    expect(keysOf(root).map((key) => key.textContent)).toEqual(['K']);
  });

  it('AC-9.KB5 When keys is blank and there is no content or only whitespace, Then the host has the empty attribute', async () => {
    const bare = await renderKbd('<au-kbd platform="other"></au-kbd>');
    expect(bare.root).toHaveAttribute('empty');
    const blank = await renderKbd('<au-kbd platform="other">   \n </au-kbd>');
    expect(blank.root).toHaveAttribute('empty');
  });

  it('AC-9.KB5 When text is slotted later, Then slotchange removes empty', async () => {
    const { root, waitForChanges } = await renderKbd('<au-kbd platform="other"></au-kbd>');
    expect(root).toHaveAttribute('empty');
    root.append(root.ownerDocument.createTextNode('Fn'));
    fireSlotchange(root);
    await waitForChanges();
    expect(root).not.toHaveAttribute('empty');
  });

  it('AC-9.KB5 When keys is set on an empty host, Then empty is removed', async () => {
    const { root, waitForChanges } = await renderKbd('<au-kbd platform="other"></au-kbd>');
    expect(root).toHaveAttribute('empty');
    root.keys = 'K';
    await waitForChanges();
    expect(root).not.toHaveAttribute('empty');
  });

  it('AC-9.KB5 When a consumer writes empty on a host with keys="K", Then the component removes it', async () => {
    const { root } = await renderKbd('<au-kbd keys="K" platform="other" empty></au-kbd>');
    expect(root).not.toHaveAttribute('empty');
  });
});

describe('Given au-kbd localization (KD-D9)', () => {
  it('AC-9.KB6 When keyNames overrides Mod and blanks Shift, Then key 1 reads Commande, key 2 keeps Shift and both keep their glyphs', async () => {
    const { root, waitForChanges } = await renderKbd(
      '<au-kbd keys="Mod+Shift+K" platform="apple"></au-kbd>',
    );
    root.keyNames = { mod: 'Commande', shift: '  ' };
    await waitForChanges();
    const [mod, shift] = keysOf(root) as [HTMLElement, HTMLElement];
    expect(nameOf(mod)?.textContent).toBe('Commande');
    expect(glyphOf(mod)?.textContent).toBe('⌘');
    expect(nameOf(shift)?.textContent).toBe('Shift');
    expect(glyphOf(shift)?.textContent).toBe('⇧');
  });
});

describe('Given au-kbd is a presentation only (KD-D12)', () => {
  it('AC-9.KB7 When keys, platform and keyNames change, Then no event is dispatched from the host', async () => {
    const { root, waitForChanges } = await renderKbd(
      '<au-kbd keys="Mod+K" platform="apple"></au-kbd>',
    );
    const dispatched = vi.spyOn(root, 'dispatchEvent');
    root.keys = 'Shift+K';
    root.platform = 'other';
    root.keyNames = { shift: 'Majuscule' };
    await waitForChanges();
    expect(dispatched).not.toHaveBeenCalled();
  });

  it('AC-9.KB7 When an au-kbd is attached, Then it adds no keydown listener anywhere', async () => {
    const added: string[] = [];
    const original = EventTarget.prototype.addEventListener;
    vi.spyOn(EventTarget.prototype, 'addEventListener').mockImplementation(function (
      this: EventTarget,
      ...args: Parameters<typeof original>
    ) {
      added.push(String(args[0]));
      return original.apply(this, args);
    });
    await renderKbd('<au-kbd keys="Mod+K" platform="apple"></au-kbd>');
    expect(added.filter((type) => type.startsWith('key'))).toEqual([]);
  });
});

describe('Given au-kbd platform detection (KD-D3)', () => {
  const stub = (platform: string | undefined, userAgentData?: { platform: string }) => {
    Object.defineProperty(navigator, 'platform', { value: platform, configurable: true });
    Object.defineProperty(navigator, 'userAgentData', {
      value: userAgentData,
      configurable: true,
    });
  };

  afterEach(() => {
    // Remove the own properties so the prototype's values apply again.
    Reflect.deleteProperty(navigator, 'platform');
    Reflect.deleteProperty(navigator, 'userAgentData');
  });

  it('AC-9.KB8 When navigator.platform is MacIntel and platform is auto, Then the host reflects auto and key 1 is the command glyph', async () => {
    stub('MacIntel');
    const { root } = await renderKbd('<au-kbd keys="Mod+K"></au-kbd>');
    expect(root).toHaveAttribute('platform', 'auto');
    const [first] = keysOf(root) as [HTMLElement];
    expect(glyphOf(first)?.textContent).toBe('⌘');
  });

  it('AC-9.KB8 When navigator.platform is Win32 and platform is auto, Then key 1 is Ctrl', async () => {
    stub('Win32');
    const { root } = await renderKbd('<au-kbd keys="Mod+K"></au-kbd>');
    const [first] = keysOf(root) as [HTMLElement];
    expect(glyphOf(first)?.textContent).toBe('Ctrl');
  });

  it('AC-9.KB8 When platform="other" on a Mac, Then the explicit value wins', async () => {
    stub('MacIntel');
    const { root } = await renderKbd('<au-kbd keys="Mod+K" platform="other"></au-kbd>');
    const [first] = keysOf(root) as [HTMLElement];
    expect(glyphOf(first)?.textContent).toBe('Ctrl');
  });
});
