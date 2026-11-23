import { type ElementHandle, type Page } from '@playwright/test';

/** The registered region of the page (`showToast()` registers it under a global symbol, spec R3). */
export const regionHandle = async (page: Page): Promise<ElementHandle> => {
  const handle = await page.evaluateHandle(
    () =>
      (document as unknown as Record<symbol, HTMLElement>)[
        Symbol.for('@re-code/aurora/toast-region')
      ],
  );
  return handle.asElement()!;
};

/** A part inside the nth `au-toast` (for example `dismiss` or `action`). */
export const toastPart = async (
  page: Page,
  index: number,
  part: string,
): Promise<ElementHandle> => {
  const handle = await page.evaluateHandle(
    ([position, name]) => {
      const region = (document as unknown as Record<symbol, HTMLElement>)[
        Symbol.for('@re-code/aurora/toast-region')
      ];
      const toast = region?.shadowRoot?.querySelectorAll('au-toast')[position as number];
      return toast?.shadowRoot?.querySelector(`[part="${name}"]`);
    },
    [index, part] as const,
  );
  return handle.asElement()!;
};

/** The message text of every visible toast, in DOM order. */
export const toastTexts = (page: Page): Promise<string[]> =>
  page.evaluate(() => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    return Array.from(region?.shadowRoot?.querySelectorAll('au-toast') ?? []).map((toast) =>
      Array.from(toast.childNodes)
        .filter((node) => node.nodeType === 3)
        .map((node) => node.textContent ?? '')
        .join('')
        .trim(),
    );
  });

/** The text of one announcer of the region (`status` or `alert`). Poll it: writes are delayed (R10). */
export const announcerText = (page: Page, role: 'status' | 'alert'): Promise<string> =>
  page.evaluate((name) => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    return region?.shadowRoot?.querySelector(`[role="${name}"]`)?.textContent ?? '';
  }, role);

/** The announcer element, as a handle for the AX helper. */
export const announcerHandle = async (
  page: Page,
  role: 'status' | 'alert',
): Promise<ElementHandle> => {
  const handle = await page.evaluateHandle((name) => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    return region?.shadowRoot?.querySelector(`[role="${name}"]`);
  }, role);
  return handle.asElement()!;
};

/** The parent of the region as `tag#id`, for example `au-dialog#dialog` or `body`. */
export const regionParent = (page: Page): Promise<string> =>
  page.evaluate(() => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    const parent = region?.parentElement;
    return parent ? `${parent.tagName.toLowerCase()}${parent.id ? `#${parent.id}` : ''}` : 'none';
  });

/** The viewport box of the region's stack (`[part="stack"]`), which is not animated. */
export const stackBox = (page: Page) =>
  page.evaluate(() => {
    const region = (document as unknown as Record<symbol, HTMLElement>)[
      Symbol.for('@re-code/aurora/toast-region')
    ];
    const rect = region?.shadowRoot?.querySelector('[part="stack"]')?.getBoundingClientRect();
    return rect
      ? {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right,
          width: rect.width,
          height: rect.height,
        }
      : undefined;
  });
