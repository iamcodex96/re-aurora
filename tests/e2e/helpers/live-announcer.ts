import type { ElementHandle, Page } from '@playwright/test';
import { recordAnnouncements, type AnnouncementRecord } from '../../helpers/live-announcer';

export const ANNOUNCER_MODULE = '/dist/collection/shared/live-announcer/index.js';

declare global {
  interface Window {
    __announce?: (text: string, options?: { politeness?: string; key?: string }) => void;
    __recorder?: { records: AnnouncementRecord[]; stop(): void };
  }
}

/**
 * Module-script prelude of an announcer fixture: exposes `announce` and starts the shared test
 * recorder (`tests/helpers/live-announcer.ts`, injected as source) before anything is announced.
 */
const PRELUDE = `
import { announce } from '${ANNOUNCER_MODULE}';
const recordAnnouncements = ${recordAnnouncements.toString()};
window.__announce = announce;
window.__recorder = recordAnnouncements(document);
`;

export const announcerFixtureScript = (setup = ''): string =>
  `<script type="module">${PRELUDE}\n${setup}\nwindow.__ready = true;</script>`;

/** The `status` or `alert` element of the announcer, as a handle for the AX helper. */
export async function announcerElement(
  page: Page,
  role: 'status' | 'alert' = 'status',
): Promise<ElementHandle> {
  const handle = await page.evaluateHandle(
    (name) =>
      document
        .querySelector('[data-aurora-live-announcer]')
        ?.shadowRoot?.querySelector(`[role="${name}"]`),
    role,
  );
  return handle.asElement()!;
}

/** The text of the `status` or `alert` element, or `''` before the host exists. Poll it. */
export const announcerContent = (
  page: Page,
  role: 'status' | 'alert' = 'status',
): Promise<string> =>
  page.evaluate(
    (name) =>
      document
        .querySelector('[data-aurora-live-announcer]')
        ?.shadowRoot?.querySelector(`[role="${name}"]`)?.textContent ?? '',
    role,
  );

/** The parent of the announcer host as `tag#id`, `none` when there is no host. */
export const hostParent = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const parent = document.querySelector('[data-aurora-live-announcer]')?.parentElement;
    return parent ? `${parent.tagName.toLowerCase()}${parent.id ? `#${parent.id}` : ''}` : 'none';
  });

/** The records the in-page recorder has collected so far. */
export const announcementRecords = (page: Page): Promise<AnnouncementRecord[]> =>
  page.evaluate(() => window.__recorder?.records ?? []);
