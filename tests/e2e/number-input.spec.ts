import { expect, test, type APIRequestContext, type Locator, type Page } from '@playwright/test';
import {
  THEMES,
  applyTheme,
  expectNoContrastViolations,
  expectNoSeriousViolations,
  frames,
  openStoryAt,
  probe,
} from './helpers/navigation';
import { listStoryNames, resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

const TITLE = 'Forms/Number Input';
const POLL = { timeout: 5000 };

type NumberInputHost = HTMLElement & { value: string };

interface RecordedEvent {
  type: string;
  /** True when the event target, seen at the document, is the number input host itself. */
  onHost: boolean;
  /** The host `value` when the listener ran. */
  value: string;
  entries: string[][];
}

declare global {
  interface Window {
    __numberInputEvents?: RecordedEvent[];
  }
}

async function openStory(
  page: Page,
  request: APIRequestContext,
  name: string,
  readySelector = 'au-number-input >> nth=0',
): Promise<void> {
  await openStoryAt(page, request, TITLE, name, readySelector);
  // The component has rendered its native input.
  await expect(page.locator('au-number-input input[type="number"]').first()).toBeVisible();
}

/** Record `input` and `change` from the hosts, and form submit and reset, at the document. */
async function recordEvents(page: Page): Promise<void> {
  await page.evaluate(() => {
    window.__numberInputEvents = [];
    for (const type of ['input', 'change']) {
      document.addEventListener(type, (event) => {
        const target = event.target as HTMLElement;
        if (target.tagName === 'AU-NUMBER-INPUT') {
          window.__numberInputEvents?.push({
            type,
            onHost: true,
            value: (target as NumberInputHost).value,
            entries: [],
          });
        }
      });
    }
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const entries: string[][] = [];
        if (type === 'submit') {
          new FormData(event.target as HTMLFormElement).forEach((value, key) =>
            entries.push([key, String(value)]),
          );
        }
        window.__numberInputEvents?.push({ type, onHost: false, value: '', entries });
      });
    }
  });
}

const events = (page: Page, ...types: string[]): Promise<RecordedEvent[]> =>
  page.evaluate(
    (wanted) => (window.__numberInputEvents ?? []).filter((event) => wanted.includes(event.type)),
    types,
  );

const field = (page: Page, selector: string): Locator => page.locator(selector);
const inputOf = (host: Locator): Locator => host.locator('input[type="number"]');
const increment = (host: Locator): Locator => host.locator('button[part="increment"]');
const decrement = (host: Locator): Locator => host.locator('button[part="decrement"]');
const hostValue = (host: Locator): Promise<string> =>
  host.evaluate((element) => (element as NumberInputHost).value);

/** The element holding focus, as a chain through shadow roots (`au-number-input > input`). */
const focusChain = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const chain: string[] = [];
    let element: Element | null = document.activeElement;
    while (element) {
      chain.push(element.tagName.toLowerCase());
      element = element.shadowRoot?.activeElement ?? null;
    }
    return chain.join(' > ');
  });

function channels(value: string): [number, number, number, number] {
  const numbers = (value.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number);
  if (value.startsWith('color(srgb')) {
    const [r = 0, g = 0, b = 0, a = 1] = numbers;
    return [r * 255, g * 255, b * 255, a];
  }
  const [r = 0, g = 0, b = 0, a = 1] = numbers;
  return [r, g, b, a];
}

function luminance([r, g, b]: [number, number, number, number]): number {
  const linear = [r, g, b].map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(foreground: string, background: string): number {
  const a = luminance(channels(foreground));
  const b = luminance(channels(background));
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** A computed style of an element, by CSS property. */
const style = (locator: Locator, property: string): Promise<string> =>
  locator.evaluate((element, prop) => getComputedStyle(element).getPropertyValue(prop), property);

test.describe('Given au-number-input keyboard and pointer behavior', () => {
  test('AC-7.NI4 When Tab reaches the Playground field, Then focus is in the input and the next Tab leaves the component; ArrowUp steps the value natively', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = field(page, 'au-number-input');
    await page.keyboard.press('Tab');
    expect(await focusChain(page)).toBe('au-number-input > input');
    const before = Number(await hostValue(host));

    await page.keyboard.press('ArrowUp');
    expect(Number(await hostValue(host))).toBe(before + 1);
    await expect(inputOf(host)).toBeFocused();

    await page.keyboard.press('Tab');
    expect(await focusChain(page)).not.toContain('au-number-input');
  });

  test('AC-7.NI4 When Increase is clicked in the focused field, Then focus stays in the input and the value is incremented', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = field(page, 'au-number-input');
    await inputOf(host).focus();
    const before = Number(await hostValue(host));

    await increment(host).click();

    expect(Number(await hostValue(host))).toBe(before + 1);
    expect(await focusChain(page)).toBe('au-number-input > input');
    // One input and one change for the click, with the host as the target and the value updated.
    const seen = await events(page, 'input', 'change');
    expect(seen.map((event) => event.type)).toEqual(['input', 'change']);
    expect(seen.every((event) => event.onHost && event.value === String(before + 1))).toBe(true);
  });

  test('AC-7.NI4 When Decrease is clicked while focus is elsewhere, Then the input takes focus and the value is decremented', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    const host = field(page, 'au-number-input');
    const before = Number(await hostValue(host));
    expect(await focusChain(page)).not.toContain('au-number-input');

    await decrement(host).click();

    expect(Number(await hostValue(host))).toBe(before - 1);
    expect(await focusChain(page)).toBe('au-number-input > input');
  });

  test('AC-7.NI4 When the user types a number, Then the document sees the input events with the host as target', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await recordEvents(page);
    const host = field(page, 'au-number-input');
    await inputOf(host).fill('');
    await inputOf(host).pressSequentially('42');

    expect(await hostValue(host)).toBe('42');
    const inputs = await events(page, 'input');
    expect(inputs.length).toBeGreaterThanOrEqual(2);
    expect(inputs.every((event) => event.onHost)).toBe(true);
  });
});

test.describe('Given au-number-input in a form', () => {
  const openForm = (page: Page, request: APIRequestContext) =>
    openStory(page, request, 'Usage', '#number-input-form');

  test('AC-7.NI5 When 7 is typed into a field with max 5, Then the form is invalid with the browser message and no submit happens', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    await recordEvents(page);
    const qty = field(page, 'au-number-input[name="qty"]');
    await inputOf(qty).fill('7');
    expect(await hostValue(qty)).toBe('7');

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    const state = await page.locator('#number-input-form').evaluate((form) => {
      const host = form.querySelector('au-number-input[name="qty"]');
      const input = host?.shadowRoot?.querySelector('input') ?? null;
      return {
        valid: (form as HTMLFormElement).checkValidity(),
        rangeOverflow: input?.validity.rangeOverflow ?? false,
        message: input?.validationMessage ?? '',
      };
    });
    expect(state.valid).toBe(false);
    expect(state.rangeOverflow).toBe(true);
    expect(state.message).not.toBe('');
    expect(await events(page, 'submit')).toHaveLength(0);
  });

  test('AC-7.NI5 When a valid value is submitted, Then FormData has it, and nothing from a disabled field or a disabled fieldset', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    await recordEvents(page);
    const qty = field(page, 'au-number-input[name="qty"]');
    await inputOf(qty).fill('4');
    await increment(qty).click();
    expect(await hostValue(qty)).toBe('5');

    await page.getByRole('button', { name: 'Submit', exact: true }).click();

    await expect.poll(async () => (await events(page, 'submit')).length, POLL).toBe(1);
    const [submit] = await events(page, 'submit');
    const entries = submit?.entries ?? [];
    expect(entries.find(([key]) => key === 'qty')?.[1]).toBe('5');
    expect(entries.some(([key]) => key === 'off')).toBe(false);
    expect(entries.some(([key]) => key === 'inside')).toBe(false);
  });

  test('AC-7.NI5 When the form is reset, Then the field returns to its default and neither input nor change fires', async ({
    page,
    request,
  }) => {
    await openForm(page, request);
    const qty = field(page, 'au-number-input[name="qty"]');
    await inputOf(qty).fill('4');
    // Leaving the field commits it with a native change, which is not the reset's doing.
    await inputOf(qty).blur();
    await recordEvents(page);

    await page.getByRole('button', { name: 'Reset', exact: true }).click();

    await expect.poll(() => hostValue(qty), POLL).toBe('2');
    await expect(inputOf(qty)).toHaveValue('2');
    expect(await events(page, 'reset')).toHaveLength(1);
    expect(await events(page, 'input', 'change')).toHaveLength(0);
  });
});

test.describe('Given au-number-input size and direction', () => {
  test('AC-7.NI6 When size is small, Then both steppers are at least 24 by 24 CSS px', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    const host = field(page, '[data-variant="small"]');
    for (const stepper of [decrement(host), increment(host)]) {
      const box = await stepper.boundingBox();
      expect(box?.width ?? 0).toBeGreaterThanOrEqual(24);
      expect(box?.height ?? 0).toBeGreaterThanOrEqual(24);
    }
  });

  test('AC-7.NI6 When the direction is rtl, Then the decrement button sits to the right of the input and the increment button to the left', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '[data-section="rtl"] au-number-input');
    const host = field(page, '[data-section="rtl"] au-number-input');
    const centerX = async (locator: Locator): Promise<number> => {
      const box = await locator.boundingBox();
      if (!box) throw new Error('The element has no box.');
      return box.x + box.width / 2;
    };

    const input = await centerX(inputOf(host));
    expect(await centerX(decrement(host))).toBeGreaterThan(input);
    expect(await centerX(increment(host))).toBeLessThan(input);
  });
});

test.describe('Given au-number-input in every theme', () => {
  for (const { name, theme, scheme } of THEMES) {
    test(`AC-7.NIT1 and AC-7.NIT2 When the Variants story is shown in the ${name} theme, Then axe is clean and the text and stepper glyphs reach their contrast`, async ({
      page,
      request,
    }) => {
      await openStory(page, request, 'Variants');
      await applyTheme(page, theme, scheme);
      await frames(page, 4);
      await expectNoSeriousViolations(page);
      await expectNoContrastViolations(page);

      const host = field(page, '[data-variant="default"]');
      const text = await style(inputOf(host), 'color');
      const surface = await style(host.locator('[part="field"]'), 'background-color');
      expect(contrast(text, surface), `input ${text} on ${surface}`).toBeGreaterThanOrEqual(4.5);
      for (const stepper of [decrement(host), increment(host)]) {
        const glyph = await style(stepper, 'color');
        const ground = await style(stepper, 'background-color');
        expect(contrast(glyph, ground), `stepper ${glyph} on ${ground}`).toBeGreaterThanOrEqual(3);
      }
    });
  }

  test('AC-7.NIT3 When forced colors are active, Then the steppers are ButtonText on ButtonFace and GrayText when disabled', async ({
    page,
    request,
  }) => {
    await page.emulateMedia({ forcedColors: 'active' });
    await openStory(page, request, 'Variants');
    const [buttonText, buttonFace, grayText, mark] = (await Promise.all([
      probe(page, 'color', 'ButtonText'),
      probe(page, 'background', 'ButtonFace'),
      probe(page, 'color', 'GrayText'),
      probe(page, 'color', 'Mark'),
    ])) as [string, string, string, string];

    const normal = field(page, '[data-variant="default"]');
    for (const stepper of [decrement(normal), increment(normal)]) {
      expect(await style(stepper, 'color')).toBe(buttonText);
      expect(await style(stepper, 'background-color')).toBe(buttonFace);
    }
    // The field at its limit has one disabled stepper.
    const atMax = field(page, '[data-variant="limit"]');
    expect(await style(increment(atMax), 'color')).toBe(grayText);
    expect(await style(decrement(atMax), 'color')).toBe(buttonText);
    const disabled = field(page, '[data-variant="disabled"]');
    expect(await style(increment(disabled), 'color')).toBe(grayText);
    expect(await style(disabled.locator('[part="field"]'), 'border-top-color')).toBe(grayText);
    const invalid = field(page, '[data-variant="invalid"]');
    expect(await style(invalid.locator('[part="field"]'), 'border-top-color')).toBe(mark);
  });

  test('AC-7.NIT4 When reduced motion is requested, Then the transitions of the field and the steppers are 0s, and greater than 0s otherwise', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Variants');
    const host = field(page, '[data-variant="default"]');
    const seconds = (value: string): number =>
      Math.max(
        ...value.split(',').map((part) => {
          const text = part.trim();
          return text.endsWith('ms') ? parseFloat(text) / 1000 : parseFloat(text);
        }),
      );
    const durations = () =>
      Promise.all([
        style(host.locator('[part="field"]'), 'transition-duration'),
        style(increment(host), 'transition-duration'),
      ]);
    // A consumer's own duration token must not escape the reduced-motion policy.
    await host.evaluate((element) =>
      (element as HTMLElement).style.setProperty(
        '--aurora-number-input-transition-duration',
        '300ms',
      ),
    );

    const normal = await durations();
    expect(normal.every((value) => seconds(value) > 0)).toBe(true);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect
      .poll(async () => (await durations()).every((value) => seconds(value) === 0), POLL)
      .toBe(true);
  });

  test('AC-7.NIT5 When the input is focused by keyboard, Then the field shows a visible focus ring', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Playground');
    await page.keyboard.press('Tab');
    const host = field(page, 'au-number-input');
    await expect(inputOf(host)).toBeFocused();

    const ring = host.locator('[part="field"]');
    expect(await style(ring, 'outline-style')).not.toBe('none');
    expect(parseFloat(await style(ring, 'outline-width'))).toBeGreaterThan(0);
  });

  test('AC-7.NIT6 When an ancestor fieldset is disabled, Then the input and both steppers are disabled and the field cannot be changed, and it works again when the fieldset is enabled', async ({
    page,
    request,
  }) => {
    await openStory(page, request, 'Usage', '#number-input-form');
    const fieldset = page.locator('#number-input-disabled-fieldset');
    const inside = field(page, 'au-number-input[name="inside"]');
    await expect(inputOf(inside)).toBeDisabled();
    await expect(increment(inside)).toBeDisabled();
    await expect(decrement(inside)).toBeDisabled();
    await increment(inside).click({ force: true });
    expect(await hostValue(inside)).toBe('3');

    await fieldset.evaluate((element) => {
      (element as HTMLFieldSetElement).disabled = false;
    });

    await expect(inputOf(inside)).toBeEnabled();
    await expect(increment(inside)).toBeEnabled();
    await increment(inside).click();
    expect(await hostValue(inside)).toBe('4');
  });

  test('AC-7.NIT1 When the Playground and Usage stories are shown in the default theme, Then axe is clean', async ({
    page,
    request,
  }) => {
    for (const name of ['Playground', 'Usage']) {
      await openStory(page, request, name);
      await frames(page, 3);
      await expectNoSeriousViolations(page);
    }
  });
});

test.describe('Given the au-number-input stories', () => {
  test('AC-7.NI7 When the catalogue is read, Then there are exactly the Playground, Variants and Usage stories and Usage has every section in order with its controls disabled', async ({
    page,
    request,
  }) => {
    // `listStoryNames` sorts, as it does for every component (components.spec.ts).
    expect(await listStoryNames(request, TITLE)).toEqual(['Playground', 'Usage', 'Variants']);

    await page.goto(await resolveStoryUrl(request, TITLE, 'Usage'));
    await waitForStoryContent(page, '[data-section="basic"]');
    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual([
      'basic',
      'limits',
      'step',
      'states',
      'localization',
      'rtl',
      'form',
      'theming',
    ]);
    for (const section of sections) {
      await expect(
        page.locator(`[data-section="${section}"] au-number-input`).first(),
      ).toBeVisible();
    }
    await expect(page.locator('[data-section] code').first()).toBeVisible();

    const disabled = await page.evaluate(() => {
      const preview = (
        window as unknown as {
          __STORYBOOK_PREVIEW__?: {
            currentRender?: { story?: { parameters?: { controls?: { disable?: boolean } } } };
          };
        }
      ).__STORYBOOK_PREVIEW__;
      return preview?.currentRender?.story?.parameters?.controls?.disable;
    });
    expect(disabled).toBe(true);
  });
});
