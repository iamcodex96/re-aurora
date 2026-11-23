import type { CDPSession, ElementHandle, Page } from '@playwright/test';

export interface AxNode {
  /** Chromium's computed role, for example `button`. */
  role: string | undefined;
  /** The computed accessible name. */
  name: string | undefined;
  /** The computed accessible description. */
  description: string | undefined;
  /** The `expanded` AX property, including the state implied by a popover invoker. */
  expanded: boolean | undefined;
  /** The `pressed` AX property of a toggle button (`aria-pressed`). Undefined when the node is not a toggle. */
  pressed: 'true' | 'false' | 'mixed' | undefined;
  /** The `hasPopup` AX property (`aria-haspopup`), for example `menu`. */
  hasPopup: string | undefined;
  /** True when the node is disabled (`disabled` property, or `aria-disabled`). False otherwise. */
  disabled: boolean;
  /** The ids of the elements the node controls (`aria-controls`, `ariaControlsElements`), from its related nodes. */
  controls: string[];
  /** True when Chromium leaves the node out of the accessibility tree (for example under an open modal). */
  ignored: boolean;
  /** The names of the reasons it is ignored, for example `activeModalDialog`. Empty when it is not ignored. */
  ignoredReasons: string[];
}

interface CdpAxValue {
  value?: unknown;
  relatedNodes?: Array<{ idref?: string }>;
}

interface CdpAxNode {
  ignored?: boolean;
  ignoredReasons?: Array<{ name: string }>;
  role?: CdpAxValue;
  name?: CdpAxValue;
  description?: CdpAxValue;
  properties?: Array<{ name: string; value?: CdpAxValue }>;
}

const text = (value: CdpAxValue | undefined): string | undefined =>
  typeof value?.value === 'string' ? value.value : undefined;

/**
 * Read an element's node from Chromium's accessibility tree through the DevTools protocol.
 *
 * Playwright's own accessible-description, aria-snapshot and role-state matchers do not see
 * element-reflected relations (`ariaDescribedByElements`, `popoverTargetElement`) or the expanded
 * state implied by a popover invoker, so any ARIA assertion that depends on them must use this
 * helper (spec C17). It works through open shadow roots. Chromium only.
 *
 * `pressed`, `hasPopup`, `disabled` and `controls` read the toggle, popup, disabled and controls
 * properties. `aria-current` is not exposed by the CDP tree (spec phase5-step5, S6), so it cannot be
 * asserted here: assert the inner element's attribute and run axe instead.
 *
 * `ignored` and `ignoredReasons` tell whether Chromium dropped the node, which is how a modal
 * dialog's inertness shows (`activeModalDialog`). Playwright's role engine does not see it (toast
 * spec R16, S22).
 */
export async function axNode(page: Page, handle: ElementHandle): Promise<AxNode> {
  const session: CDPSession = await page.context().newCDPSession(page);
  try {
    const slot = '__auAxProbe';
    await handle.evaluate((element, key) => {
      (window as unknown as Record<string, unknown>)[key] = element;
    }, slot);
    const { result } = await session.send('Runtime.evaluate', { expression: `window.${slot}` });
    if (!result.objectId) throw new Error('Could not resolve the element in the browser.');
    const { node } = await session.send('DOM.describeNode', { objectId: result.objectId });
    await session.send('Runtime.releaseObject', { objectId: result.objectId });
    const { nodes } = (await session.send('Accessibility.getPartialAXTree', {
      backendNodeId: node.backendNodeId,
      fetchRelatives: false,
    })) as { nodes: CdpAxNode[] };
    const ax = nodes[0];
    if (!ax) throw new Error('The element has no node in the accessibility tree.');
    const property = (name: string): CdpAxValue | undefined =>
      ax.properties?.find((candidate) => candidate.name === name)?.value;
    const expanded = property('expanded')?.value;
    const pressed = property('pressed')?.value;
    const hasPopup = property('hasPopup')?.value;
    return {
      role: text(ax.role),
      name: text(ax.name),
      description: text(ax.description),
      expanded: typeof expanded === 'boolean' ? expanded : undefined,
      pressed:
        pressed === 'true' || pressed === 'false' || pressed === 'mixed' ? pressed : undefined,
      hasPopup: typeof hasPopup === 'string' ? hasPopup : undefined,
      disabled: property('disabled')?.value === true,
      controls: (property('controls')?.relatedNodes ?? []).flatMap((node) =>
        node.idref ? [node.idref] : [],
      ),
      ignored: ax.ignored === true,
      ignoredReasons: (ax.ignoredReasons ?? []).map((reason) => reason.name),
    };
  } finally {
    await handle.evaluate((_element, key) => {
      delete (window as unknown as Record<string, unknown>)[key];
    }, '__auAxProbe');
    await session.detach();
  }
}
