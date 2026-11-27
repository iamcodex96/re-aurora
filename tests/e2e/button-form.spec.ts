import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { resolveStoryUrl, waitForStoryContent } from './helpers/storybook';

interface RecordedEvent {
  type: string;
  formId: string;
  submitterIsNull?: boolean | undefined;
  entries?: string[][] | undefined;
}

declare global {
  interface Window {
    __buttonFormEvents?: RecordedEvent[];
    __buttonFormClicks?: number;
  }
}

const SUBMIT = { name: 'Submit', exact: true } as const;
const RESET = { name: 'Reset', exact: true } as const;

/** Open the Usage story and record every submit and reset event at the document. */
async function openStory(
  page: Page,
  request: Parameters<typeof resolveStoryUrl>[0],
): Promise<void> {
  await page.goto(await resolveStoryUrl(request, 'Actions/Button', 'Usage'));
  await waitForStoryContent(page, '#button-main-form');
  await expect(page.getByRole('button', SUBMIT)).toBeVisible();

  await page.evaluate(() => {
    window.__buttonFormEvents = [];
    window.__buttonFormClicks = 0;
    document.addEventListener('click', () => {
      window.__buttonFormClicks = (window.__buttonFormClicks ?? 0) + 1;
    });
    const collectEntries = (form: HTMLFormElement): string[][] => {
      const entries: string[][] = [];
      new FormData(form).forEach((value, key) => entries.push([key, String(value)]));
      return entries;
    };
    for (const type of ['submit', 'reset']) {
      document.addEventListener(type, (event) => {
        const form = event.target as HTMLFormElement;
        window.__buttonFormEvents?.push({
          type,
          formId: form.id,
          submitterIsNull:
            type === 'submit' ? (event as SubmitEvent).submitter === null : undefined,
          entries: type === 'submit' ? collectEntries(form) : undefined,
        });
      });
    }
  });
}

/**
 * Replace the story's scratch area with a custom scenario so each criterion can use its own
 * form, listeners and buttons. Aurora elements are already defined by the story bundle.
 */
async function mountScenario(page: Page, markup: string): Promise<void> {
  await page.evaluate((html) => {
    const host = document.createElement('div');
    host.id = 'scenario';
    host.innerHTML = html;
    document.body.append(host);
  }, markup);
  await page.evaluate(() => customElements.whenDefined('au-button'));
}

function recorded(page: Page, type: string, formId?: string): Promise<number> {
  return page.evaluate(
    ([eventType, id]) =>
      (window.__buttonFormEvents ?? []).filter(
        (event) => event.type === eventType && (id === undefined || event.formId === id),
      ).length,
    [type, formId] as const,
  );
}

/** Let any deferred (setTimeout 0) activation work run before asserting that nothing happened. */
async function settle(page: Page): Promise<void> {
  await page.evaluate(() => new Promise<void>((resolve) => setTimeout(resolve, 150)));
}

test.describe('Given au-button type="submit" or "reset" in an ancestor form', () => {
  test('AC-1.3 When the submit button is clicked, Then exactly one submit event fires and FormData has email', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await page.getByRole('button', SUBMIT).click();

    await expect.poll(() => recorded(page, 'submit', 'button-main-form')).toBe(1);
    await settle(page);
    expect(await recorded(page, 'submit')).toBe(1);
    const events = await page.evaluate(() => window.__buttonFormEvents);
    expect(events?.[0]?.entries).toContainEqual(['email', 'person@example.com']);
  });

  test('AC-1.4 When the focused submit button receives Enter and then Space, Then one submit event fires each time', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    const button = page.getByRole('button', SUBMIT);

    await button.focus();
    await button.press('Enter');
    await expect.poll(() => recorded(page, 'submit')).toBe(1);

    await button.press('Space');
    await expect.poll(() => recorded(page, 'submit')).toBe(2);
    await settle(page);
    expect(await recorded(page, 'submit')).toBe(2);
  });

  test('AC-1.5 When submitted, Then the submitter is null, the button adds no entry and no exception is logged', async ({
    page,
    request,
  }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
    await openStory(page, request);
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console: ${message.text()}`);
    });

    await page.getByRole('button', SUBMIT).click();
    await expect.poll(() => recorded(page, 'submit')).toBe(1);
    await settle(page);

    const event = (await page.evaluate(() => window.__buttonFormEvents))?.[0];
    expect(event?.submitterIsNull).toBe(true);
    expect(event?.entries?.map(([key]) => key)).toEqual(['email']);
    expect(problems).toEqual([]);
  });

  test('AC-1.6 When a required input is empty, Then no submit event fires and the input is marked invalid', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await mountScenario(
      page,
      `<form id="invalid-form">
         <au-input name="name" label="Required name" required></au-input>
         <au-button type="submit">Send required</au-button>
       </form>`,
    );

    await page.getByRole('button', { name: 'Send required' }).click();
    await expect(page.getByLabel('Required name')).toHaveAttribute('aria-invalid', 'true');
    await settle(page);
    expect(await recorded(page, 'submit', 'invalid-form')).toBe(0);
  });

  test('AC-1.7 When the reset button is clicked after editing, Then the default value returns and one reset event fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    const email = page.getByLabel('Email address');
    await email.fill('changed@example.com');
    await expect(email).toHaveValue('changed@example.com');

    await page.getByRole('button', RESET).click();

    await expect(email).toHaveValue('person@example.com');
    await expect.poll(() => recorded(page, 'reset', 'button-main-form')).toBe(1);
    await settle(page);
    expect(await recorded(page, 'reset')).toBe(1);
  });

  test('AC-1.8 When an ancestor click listener prevents default, Then neither submit nor reset fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await mountScenario(
      page,
      `<form id="cancel-form">
         <au-input name="note" label="Cancel note" default-value="start"></au-input>
         <au-button type="submit">Cancelled submit</au-button>
         <au-button type="reset">Cancelled reset</au-button>
         <au-button type="submit" id="control-submit">Control submit</au-button>
       </form>`,
    );
    await page.evaluate(() => {
      const form = document.getElementById('cancel-form') as HTMLFormElement;
      form.addEventListener('click', (event) => {
        if ((event.target as HTMLElement).id !== 'control-submit') event.preventDefault();
      });
      form.addEventListener('submit', (event) => event.preventDefault());
    });

    await page.getByLabel('Cancel note').fill('edited');
    await page.getByRole('button', { name: 'Cancelled submit' }).click();
    await page.getByRole('button', { name: 'Cancelled reset' }).click();
    await settle(page);
    expect(await recorded(page, 'submit', 'cancel-form')).toBe(0);
    expect(await recorded(page, 'reset', 'cancel-form')).toBe(0);
    await expect(page.getByLabel('Cancel note')).toHaveValue('edited');

    // Positive control: the same form does submit when the click is not cancelled.
    await page.getByRole('button', { name: 'Control submit' }).click();
    await expect.poll(() => recorded(page, 'submit', 'cancel-form')).toBe(1);
  });

  test('AC-1.9 When a submit listener prevents default, Then the page does not navigate and the listener ran once', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    const urlBefore = page.url();
    await mountScenario(
      page,
      `<form id="prevent-form" action="/should-not-navigate" method="get">
         <au-button type="submit">Prevent submit</au-button>
       </form>`,
    );
    await page.evaluate(() => {
      const form = document.getElementById('prevent-form') as HTMLFormElement;
      let calls = 0;
      form.addEventListener('submit', (event) => {
        calls += 1;
        event.preventDefault();
        form.dataset.calls = String(calls);
      });
    });

    await page.getByRole('button', { name: 'Prevent submit' }).click();
    await expect(page.locator('#prevent-form')).toHaveAttribute('data-calls', '1');
    await settle(page);

    expect(page.url()).toBe(urlBefore);
    await expect(page.locator('#prevent-form')).toHaveAttribute('data-calls', '1');
  });

  test('AC-1.10 When a submit button is disabled or loading, Then clicking it does not submit', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await mountScenario(
      page,
      `<form id="unavailable-form">
         <au-button type="submit" disabled>Disabled submit</au-button>
         <au-button type="submit" loading>Loading submit</au-button>
         <au-button type="submit">Available submit</au-button>
       </form>`,
    );
    await page.evaluate(() =>
      document
        .getElementById('unavailable-form')
        ?.addEventListener('submit', (event) => event.preventDefault()),
    );

    await page.getByRole('button', { name: 'Disabled submit' }).click({ force: true });
    await page.getByRole('button', { name: 'Loading submit' }).click({ force: true });
    await settle(page);
    expect(await recorded(page, 'submit', 'unavailable-form')).toBe(0);

    // Positive control: an available sibling still submits.
    await page.getByRole('button', { name: 'Available submit' }).click();
    await expect.poll(() => recorded(page, 'submit', 'unavailable-form')).toBe(1);
  });

  test('AC-1.11 When inside a disabled fieldset, Then the button is disabled and submits again once the fieldset is enabled', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    const button = page.getByRole('button', { name: 'Submit from disabled fieldset' });

    await expect(button).toBeDisabled();
    await button.click({ force: true });
    await settle(page);
    expect(await recorded(page, 'submit')).toBe(0);

    await page.evaluate(() =>
      document.getElementById('button-disabled-fieldset')?.removeAttribute('disabled'),
    );
    await expect(button).toBeEnabled();
    await button.click();
    await expect.poll(() => recorded(page, 'submit', 'button-main-form')).toBe(1);
  });

  test('AC-1.12 When a submit button outside a form names it with form=, Then that form fires submit', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await page.getByRole('button', { name: 'Submit external form' }).click();

    await expect.poll(() => recorded(page, 'submit', 'button-external-form')).toBe(1);
    await settle(page);
    expect(await recorded(page, 'submit')).toBe(1);
  });

  test('AC-1.13 When type is button, default or invalid, Then neither submit nor reset fires', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await mountScenario(
      page,
      `<form id="inert-form">
         <au-input name="note" label="Inert note" default-value="start"></au-input>
         <au-button type="button">Explicit button</au-button>
         <au-button>Default button</au-button>
         <au-button type="link">Invalid type button</au-button>
         <au-button type="submit">Inert control submit</au-button>
       </form>`,
    );
    await page.evaluate(() =>
      document
        .getElementById('inert-form')
        ?.addEventListener('submit', (event) => event.preventDefault()),
    );

    await page.getByLabel('Inert note').fill('edited');
    for (const name of ['Explicit button', 'Default button', 'Invalid type button']) {
      await page.getByRole('button', { name }).click();
    }
    await settle(page);
    expect(await recorded(page, 'submit', 'inert-form')).toBe(0);
    expect(await recorded(page, 'reset', 'inert-form')).toBe(0);
    await expect(page.getByLabel('Inert note')).toHaveValue('edited');

    // Positive control: a submit sibling still works.
    await page.getByRole('button', { name: 'Inert control submit' }).click();
    await expect.poll(() => recorded(page, 'submit', 'inert-form')).toBe(1);
  });

  test('AC-1.14 When a submit button has no form owner, Then nothing throws and click still reaches listeners', async ({
    page,
    request,
  }) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openStory(page, request);
    await mountScenario(page, `<au-button type="submit">Orphan submit</au-button>`);
    const clicksBefore = await page.evaluate(() => window.__buttonFormClicks ?? 0);

    await page.getByRole('button', { name: 'Orphan submit' }).click();
    await settle(page);

    expect(await page.evaluate(() => window.__buttonFormClicks ?? 0)).toBe(clicksBefore + 1);
    expect(errors).toEqual([]);
  });

  test('AC-1.16 When the form section of the Usage story is rendered, Then axe reports no serious or critical violations', async ({
    page,
    request,
  }) => {
    await openStory(page, request);
    await expect(page.locator('[data-section="form"] au-button')).toHaveCount(4);

    const results = await new AxeBuilder({ page })
      .include('[data-section="form"]')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(
      results.violations.filter((violation) =>
        ['critical', 'serious'].includes(violation.impact ?? ''),
      ),
    ).toEqual([]);
  });
});
