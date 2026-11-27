import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import {
  expectStoryIndexed,
  listStoryNames,
  resolveStoryUrl,
  waitForStoryContent,
} from './helpers/storybook';

test.describe('Given the Storybook catalogue', () => {
  test('When Storybook starts, Then the foundational component stories are indexed', async ({
    request,
  }) => {
    await expectStoryIndexed(request, [
      { title: 'Actions/Button', name: 'Playground' },
      { title: 'Forms/Label', name: 'Playground' },
      { title: 'Forms/Input', name: 'Playground' },
      { title: 'Data Display/Card', name: 'Playground' },
      { title: 'Data Display/Badge', name: 'Playground' },
      { title: 'Layout/Container', name: 'Playground' },
      { title: 'Primitives/Icon', name: 'Playground' },
      { title: 'Primitives/Icon', name: 'Usage' },
      { title: 'Foundations/Design tokens', name: 'Color Tokens' },
      { title: 'Foundations/Typography', name: 'Typography Scale' },
    ]);
  });

  test('When the typography foundation story is rendered, Then it presents the complete responsive scale with the intended font roles', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Foundations/Typography', 'Typography Scale'));

    const title = page.locator('.type-hero__copy h1');
    const description = page.locator('.type-hero__copy > p');
    await expect(title).toBeVisible();
    await expect(description).toBeVisible();
    await expect
      .poll(() => title.evaluate((element) => getComputedStyle(element).fontFamily))
      .toContain('Montserrat');
    await expect
      .poll(() => description.evaluate((element) => getComputedStyle(element).fontFamily))
      .toContain('Lato');
    await expect(page.locator('au-card.type-role-card')).toHaveCount(4);
    await expect(page.locator('au-card.type-size-list')).toHaveCount(1);
    const propertyCardCount = await page.locator('au-card.type-property-card').count();
    expect(propertyCardCount).toBeGreaterThan(0);
    await expect(page.locator('.type-size-row')).toHaveCount(8);
    await expect(page.getByRole('heading', { name: 'Weight creates hierarchy.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Vertical rhythm matters.' })).toBeVisible();

    const roleGrid = page.locator('.type-role-grid');
    await expect
      .poll(() => roleGrid.evaluate((element) => getComputedStyle(element).display))
      .toBe('grid');

    const wideColumns = await roleGrid.evaluate(
      (element) => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
    );
    expect(wideColumns).toBeGreaterThan(1);

    const sampleSizes = await page
      .locator('.type-size-row__sample')
      .evaluateAll((elements) =>
        elements.map((element) => Number.parseFloat(getComputedStyle(element).fontSize)),
      );
    expect(sampleSizes).toHaveLength(8);
    expect(sampleSizes[0]!).toBeLessThan(sampleSizes[sampleSizes.length - 1]!);

    const pagePadding = await page
      .locator('au-container.storybook-typography [part=container]')
      .first()
      .evaluate((element) => getComputedStyle(element).paddingInline);
    expect(pagePadding).not.toBe('0px');

    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        roleGrid.evaluate(
          (element) => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length,
        ),
      )
      .toBe(1);
    const hasHorizontalOverflow = await page
      .locator('.storybook-typography')
      .evaluate((element) => element.scrollWidth > element.clientWidth);
    expect(hasHorizontalOverflow).toBe(false);
  });
});

test.describe('Given au-badge', () => {
  test('When the Storybook catalogue is read, Then the badge has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Data Display/Badge')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents every size, the pill shape and in-context use', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Badge', 'Usage'));

    const sizes = page.locator('[data-section="size"] au-badge');
    await expect(sizes).toHaveCount(2);
    await expect(page.locator('[data-section="size"] au-badge[size="small"]')).toHaveCount(1);
    await expect(page.locator('[data-section="size"] au-badge[size="medium"]')).toHaveCount(1);

    await expect(page.locator('[data-section="shape"] au-badge')).toHaveCount(4);
    await expect(page.locator('[data-section="shape"] au-badge[pill]')).toHaveCount(2);

    await expect(page.locator('[data-section="context"] au-badge').first()).toBeVisible();
    await expect(page.locator('[data-section="size"] article code').first()).toContainText(
      'size="small"',
    );
  });

  test('When the variants story is rendered, Then semantic colors and visual treatments are available', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Badge', 'Variants'));

    await expect(page.locator('au-badge')).toHaveCount(21);
    await expect(page.locator('au-badge[variant="soft"]')).toHaveCount(7);
    await expect(page.locator('au-badge[variant="solid"]')).toHaveCount(7);
    await expect(page.locator('au-badge[variant="outline"]')).toHaveCount(7);
  });

  test('When badges are rendered, Then they remain non-interactive and axe reports no serious violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Badge', 'Playground'));
    const badge = page.locator('au-badge').first();
    await expect(badge).toBeVisible();
    await expect(badge).toContainText('Published');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-container', () => {
  test('When the Storybook catalogue is read, Then the container has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Layout/Container')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the variants story is rendered, Then each supported maximum-width preset is available', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Layout/Container', 'Variants'));
    await waitForStoryContent(page, 'au-container >> nth=0');

    await expect(page.locator('au-container')).toHaveCount(6);
    for (const size of ['small', 'medium', 'large', 'extraLarge', 'wide', 'fluid']) {
      await expect(page.locator(`au-container[size="${size}"]`)).toHaveCount(1);
    }
  });

  test('When the usage story is rendered, Then it documents width, gutter, margin and centering', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Layout/Container', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['size', 'gutter', 'margin', 'centered']);

    for (const size of ['small', 'medium', 'large', 'extraLarge', 'wide', 'fluid']) {
      await expect(page.locator(`[data-section="size"] au-container[size="${size}"]`)).toHaveCount(
        1,
      );
    }
    await expect(page.locator('[data-section="gutter"] au-container')).toHaveCount(7);
    await expect(page.locator('[data-section="margin"] au-container')).toHaveCount(8);
    await expect(page.locator('[data-section="centered"] au-container')).toHaveCount(2);
    await expect(page.locator('[data-section="centered"] au-container[centered]')).toHaveCount(1);
    await expect(page.locator('[data-section="size"] article code').first()).toContainText(
      'size="small"',
    );
  });

  test('When the usage story is rendered, Then each gutter changes the inline padding and axe reports no serious violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Layout/Container', 'Usage'));
    await waitForStoryContent(page, '[data-section="gutter"] au-container >> nth=0');

    const paddings = await page
      .locator('[data-section="gutter"] au-container')
      .evaluateAll((elements) =>
        elements.map(
          (element) =>
            getComputedStyle(element.shadowRoot?.querySelector('[part="container"]') as Element)
              .paddingInlineStart,
        ),
      );
    expect(paddings[0]).toBe('0px');
    expect(new Set(paddings).size).toBe(7);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });

  test('When a centered container is rendered, Then its width wrapper uses the shared spacing tokens', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Layout/Container', 'Playground'));
    const wrapper = page.locator('au-container').locator('[part="container"]');
    await expect(wrapper).toBeVisible();
    await expect
      .poll(() => wrapper.evaluate((element) => getComputedStyle(element).paddingInline))
      .not.toBe('0px');

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-card', () => {
  test('When the Storybook catalogue is read, Then the card has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Data Display/Card')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the playground story is rendered, Then header, body and footer slots are available', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Card', 'Playground'));

    const card = page.locator('au-card').first();
    await expect(card).toBeVisible();
    await expect(card.locator('[slot="header"]')).toContainText('Card heading');
    await expect(card.locator('.card-story__body')).toContainText('consumer-owned content');
    await expect(card.locator('[slot="footer"]')).toContainText('Last updated just now');
  });

  test('When the usage story is rendered, Then it documents every padding preset and the slot composition', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Card', 'Usage'));

    await expect(page.locator('[data-section="padding"] au-card')).toHaveCount(7);
    for (const padding of [
      'none',
      'extraSmall',
      'small',
      'medium',
      'large',
      'extraLarge',
      'doubleExtraLarge',
    ]) {
      await expect(
        page.locator(`[data-section="padding"] au-card[padding="${padding}"]`),
      ).toHaveCount(1);
    }

    const composed = page.locator('[data-section="composition"] au-card');
    await expect(composed).toHaveCount(2);
    await expect(composed.first().locator('[slot="header"]')).toContainText('Account overview');
    await expect(composed.first().locator('[slot="footer"]')).toContainText('Footer slot');
    await expect(composed.nth(1).locator('[slot]')).toHaveCount(0);
  });

  test('When variants are displayed, Then each card uses its requested visual treatment', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Card', 'Variants'));

    await expect(page.locator('au-card')).toHaveCount(4);
    for (const variant of ['surface', 'outlined', 'elevated', 'glass']) {
      await expect(page.locator(`au-card[variant="${variant}"]`)).toHaveCount(1);
    }
  });

  test('When a consumer overrides the card surface token, Then the shadow surface inherits it', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Card', 'Playground'));

    const container = page.locator('au-card').locator('[part="container"]');
    await expect(container).toBeVisible();
    await page.locator('html').evaluate((element) => {
      element.style.setProperty('--aurora-card-background', 'rgb(1, 2, 3)');
    });

    await expect
      .poll(() => container.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(1, 2, 3)');
  });

  test('When the playground story is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Data Display/Card', 'Playground'));

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given the au-button stories', () => {
  test('When the Storybook catalogue is read, Then the button has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Actions/Button')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the variants story is rendered, Then every variant and the disabled and loading states are shown', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Variants'));

    await expect(page.locator('au-button')).toHaveCount(8);
    for (const variant of ['Primary', 'Secondary', 'Outline', 'Ghost', 'Danger']) {
      await expect(page.getByRole('button', { name: variant, exact: true })).toHaveCount(1);
    }
    await expect(page.locator('au-button[variant="danger"]')).toHaveCount(1);
    await expect(page.locator('au-button[disabled]')).toHaveCount(1);
    await expect(page.locator('au-button[loading]')).toHaveCount(1);
  });

  test('When the usage story is rendered, Then it documents the size scale, states, form association, toggle, menu trigger and links', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Usage'));

    for (const section of ['size', 'states', 'form', 'toggle', 'menu', 'links']) {
      await expect(page.locator(`[data-section="${section}"]`), section).toHaveCount(1);
    }
    for (const size of ['small', 'medium', 'large']) {
      await expect(page.locator(`[data-section="size"] au-button[size="${size}"]`)).toHaveCount(1);
    }
    await expect(page.locator('[data-section="size"] article code').first()).toContainText(
      'size="small"',
    );
    await expect(page.locator('[data-section="states"] au-button[disabled]')).toHaveCount(1);
    await expect(page.locator('[data-section="states"] au-button[loading]')).toHaveCount(1);
    await expect(
      page.locator('[data-section="form"] au-button[type="submit"]').first(),
    ).toBeVisible();
    await expect(
      page.locator('[data-section="toggle"] au-button[aria-pressed]').first(),
    ).toBeVisible();
    await expect(page.locator('[data-section="menu"] au-button[aria-haspopup="menu"]')).toHaveCount(
      1,
    );
    await expect(page.locator('[data-section="links"] au-button[href]').first()).toBeVisible();
  });
});

test.describe('Given au-button', () => {
  test('When rendered, Then it exposes a native accessible button with a safe default type', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const button = page.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();
    await expect(button).toHaveAttribute('type', 'button');
    await expect(button).toBeEnabled();
    expect(await button.evaluate((element) => (element as HTMLButtonElement).disabled)).toBe(false);
  });

  test('When loading is active, Then the button is unavailable and keeps its accessible name', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Variants'));

    const button = page.getByRole('button', { name: 'Saving changes' });
    await expect(button).toBeDisabled();
    await expect(button).toHaveAttribute('aria-busy', 'true');
  });

  test('When a project overrides a component token, Then the native button consumes it inside Shadow DOM', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));
    await waitForStoryContent(page, 'au-button');
    const button = page.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();

    await page.locator('html').evaluate((element) => {
      element.style.setProperty('--aurora-button-primary-background', 'rgb(1, 2, 3)');
    });

    await expect
      .poll(() => button.evaluate((element) => getComputedStyle(element).backgroundColor))
      .toBe('rgb(1, 2, 3)');
  });

  test('When the default story is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));
    await expect(page.locator('au-button')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-label', () => {
  test('When the Storybook catalogue is read, Then the label has exactly the Playground, Variants and Usage stories', async ({
    request,
  }) => {
    expect(await listStoryNames(request, 'Forms/Label')).toEqual([
      'Playground',
      'Usage',
      'Variants',
    ]);
  });

  test('When the usage story is rendered, Then it documents sizes, association, the required marker and inline composition', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Usage'));
    await waitForStoryContent(page, '[data-section] >> nth=0');

    const sections = await page
      .locator('[data-section]')
      .evaluateAll((elements) => elements.map((element) => element.getAttribute('data-section')));
    expect(sections).toEqual(['size', 'associated', 'required', 'inline']);
    await expect(page.locator('[data-section="size"] au-label[size="small"]')).toHaveCount(1);
    await expect(page.locator('[data-section="size"] au-label[size="large"]')).toHaveCount(1);
    await expect(page.locator('[data-section="associated"] au-label[for]')).toHaveCount(1);
    await expect(page.locator('[data-section="required"] au-label[required]')).toHaveCount(1);
    await expect(page.locator('[data-section="inline"] au-label:not([for])')).toHaveCount(1);
    await expect(page.locator('[data-section="size"] article code').first()).toContainText(
      'size="small"',
    );
  });

  test('When the usage story is rendered, Then each associated label names its control and axe reports no serious violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Usage'));
    await expect(page.getByLabel('Work email')).toBeVisible();

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });

  test('When the variants story is rendered, Then every size and the required marker are shown', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Variants'));

    await expect(page.locator('au-label')).toHaveCount(5);
    await expect(page.locator('au-label[required]')).toHaveCount(2);
    for (const size of ['small', 'medium', 'large']) {
      await expect(page.locator(`au-label[size="${size}"]`).first()).toBeVisible();
    }
  });

  test('When for references a native control in the same tree scope, Then the control receives its accessible name', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Playground'));

    await expect(page.getByLabel('Email address')).toBeVisible();
  });

  test('When the label playground is rendered, Then axe reports no serious accessibility violations', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Forms/Label', 'Playground'));
    await expect(page.locator('au-label')).toHaveCount(1);
    await expect(page.locator('input#storybook-email')).toHaveCount(1);

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});

test.describe('Given au-button native events', () => {
  test('When activated, Then the native click event bubbles across Shadow DOM to the host', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const host = page.locator('au-button').filter({ hasText: 'Save changes' }).first();
    await expect(host.getByRole('button', { name: 'Save changes' })).toBeVisible();

    await host.evaluate((element) => {
      type ClickObservation = {
        type: string;
        bubbles: boolean;
        composed: boolean;
        targetIsHost: boolean;
      };

      const hostElement = element as HTMLElement & {
        __auroraClickObservations?: ClickObservation[];
      };
      hostElement.__auroraClickObservations = [];

      document.addEventListener('click', (event) => {
        hostElement.__auroraClickObservations?.push({
          type: event.type,
          bubbles: event.bubbles,
          composed: event.composed,
          targetIsHost: event.target === hostElement,
        });
      });
    });

    await host.getByRole('button', { name: 'Save changes' }).click();

    const observations = await host.evaluate((element) => {
      return (element as HTMLElement & { __auroraClickObservations?: unknown[] })
        .__auroraClickObservations;
    });

    expect(observations).toEqual([
      {
        type: 'click',
        bubbles: true,
        composed: true,
        targetIsHost: true,
      },
    ]);
  });

  test('When activated with the keyboard, Then the native click event is dispatched once', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Playground'));

    const host = page.locator('au-button').filter({ hasText: 'Save changes' }).first();
    const button = host.getByRole('button', { name: 'Save changes' });
    await expect(button).toBeVisible();

    await host.evaluate((element) => {
      const hostElement = element as HTMLElement & { __auroraKeyboardClickCount?: number };
      hostElement.__auroraKeyboardClickCount = 0;
      hostElement.addEventListener('click', () => {
        hostElement.__auroraKeyboardClickCount = (hostElement.__auroraKeyboardClickCount ?? 0) + 1;
      });
    });

    await button.focus();
    await button.press('Space');

    const clickCount = await host.evaluate((element) => {
      return (element as HTMLElement & { __auroraKeyboardClickCount?: number })
        .__auroraKeyboardClickCount;
    });

    expect(clickCount).toBe(1);
  });

  test('When disabled or loading, Then the native button does not dispatch click', async ({
    page,
    request,
  }) => {
    await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Variants'));

    for (const label of ['Disabled', 'Saving changes']) {
      const host = page.locator('au-button').filter({ hasText: label }).first();
      const nativeButton = host.getByRole('button');
      await expect(nativeButton).toBeDisabled();
      expect(
        await nativeButton.evaluate((element) => (element as HTMLButtonElement).disabled),
      ).toBe(true);

      await host.evaluate((element) => {
        const hostElement = element as HTMLElement & { __auroraClickCount?: number };
        hostElement.__auroraClickCount = 0;
        hostElement.addEventListener('click', () => {
          hostElement.__auroraClickCount = (hostElement.__auroraClickCount ?? 0) + 1;
        });
        hostElement.shadowRoot?.querySelector('button')?.click();
      });

      const clickCount = await host.evaluate((element) => {
        return (element as HTMLElement & { __auroraClickCount?: number }).__auroraClickCount;
      });

      expect(clickCount, `${label} button should not emit click`).toBe(0);
    }
  });
});
