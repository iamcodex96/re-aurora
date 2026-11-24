import { expect, type APIRequestContext, type Page } from '@playwright/test';
import {
  matchesStoryIdentity,
  normalizeStoryLabel,
  type StorybookStoryIdentity,
} from './storybook-identity';

interface StorybookIndexEntry extends StorybookStoryIdentity {
  readonly id: string;
  readonly type: string;
}

interface StorybookIndex {
  entries?: Record<string, StorybookIndexEntry>;
}

function describeAvailableStories(entries: StorybookIndexEntry[]): string {
  return entries
    .filter((entry) => entry.type === 'story')
    .map((entry) => `${entry.title ?? '<no title>'} / ${entry.name ?? '<no name>'} [${entry.id}]`)
    .join('\n');
}

/** Resolve a story using its public title/name instead of a generated Storybook ID. */
export async function resolveStoryUrl(
  request: APIRequestContext,
  title: string,
  name: string,
): Promise<string> {
  const response = await request.get('/index.json');
  expect(response.ok(), `Could not load Storybook index (HTTP ${response.status()}).`).toBeTruthy();

  const index = (await response.json()) as StorybookIndex;
  const entries = Object.values(index.entries ?? {});
  const story = entries.find((entry) => matchesStoryIdentity(entry, { title, name }));

  const missingMessage = [
    `Storybook story "${title} / ${name}" was not found in /index.json.`,
    'Available stories:',
    describeAvailableStories(entries),
  ].join('\n');

  expect(story, missingMessage).toBeDefined();
  if (!story) {
    throw new Error(missingMessage);
  }

  return `/iframe.html?id=${encodeURIComponent(story.id)}&viewMode=story`;
}

/** Assert that an expected story exists before running checks against its rendered content. */
export async function expectStoryIndexed(
  request: APIRequestContext,
  expectedStories: ReadonlyArray<{ title: string; name: string }>,
): Promise<void> {
  const response = await request.get('/index.json');
  expect(response.ok(), `Could not load Storybook index (HTTP ${response.status()}).`).toBeTruthy();

  const index = (await response.json()) as StorybookIndex;
  const entries = Object.values(index.entries ?? {});

  for (const expected of expectedStories) {
    expect(
      entries.some((entry) => matchesStoryIdentity(entry, expected)),
      [
        `Expected Storybook story "${expected.title} / ${expected.name}" to be indexed.`,
        'Available stories:',
        describeAvailableStories(entries),
      ].join('\n'),
    ).toBe(true);
  }
}

/** List the story names of one component title, sorted, so a spec can pin the exact story set. */
export async function listStoryNames(request: APIRequestContext, title: string): Promise<string[]> {
  const response = await request.get('/index.json');
  expect(response.ok(), `Could not load Storybook index (HTTP ${response.status()}).`).toBeTruthy();

  const index = (await response.json()) as StorybookIndex;
  return Object.values(index.entries ?? {})
    .filter(
      (entry) =>
        entry.type === 'story' &&
        normalizeStoryLabel(entry.title ?? '') === normalizeStoryLabel(title),
    )
    .map((entry) => entry.name ?? '')
    .sort();
}

/** Wait until the story's visible content is mounted and preview CSS has applied. */
export async function waitForStoryContent(page: Page, selector: string): Promise<void> {
  await expect(page.locator(selector)).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
      ),
  );
}
