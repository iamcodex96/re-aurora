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
  /** The `invalid` AX property (`aria-invalid`, or a native invalid state). `false` when the node is not invalid; undefined when the node has no such property. */
  invalid: 'true' | 'false' | 'grammar' | 'spelling' | undefined;
  /** True when the node is disabled (`disabled` property, or `aria-disabled`). False otherwise. */
  disabled: boolean;
  /** The node's numeric value (`aria-valuenow`, or the native value of a range), when it has one. */
  value: number | undefined;
  /** The `orientation` property (`aria-orientation`), for example `vertical` for a separator bar. */
  orientation: 'horizontal' | 'vertical' | undefined;
  /** The `valuemin` and `valuemax` properties. */
  valueMin: number | undefined;
  valueMax: number | undefined;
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
  value?: CdpAxValue;
  ignored?: boolean;
  ignoredReasons?: Array<{ name: string }>;
  role?: CdpAxValue;
  name?: CdpAxValue;
  description?: CdpAxValue;
  properties?: Array<{ name: string; value?: CdpAxValue }>;
}

const numberOf = (value: unknown): number | undefined =>
  typeof value === 'number' ? value : undefined;

const orientationOf = (value: unknown): 'horizontal' | 'vertical' | undefined =>
  value === 'horizontal' || value === 'vertical' ? value : undefined;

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
    const invalid = property('invalid')?.value;
    return {
      role: text(ax.role),
      name: text(ax.name),
      description: text(ax.description),
      expanded: typeof expanded === 'boolean' ? expanded : undefined,
      pressed:
        pressed === 'true' || pressed === 'false' || pressed === 'mixed' ? pressed : undefined,
      hasPopup: typeof hasPopup === 'string' ? hasPopup : undefined,
      invalid:
        invalid === 'true' || invalid === 'false' || invalid === 'grammar' || invalid === 'spelling'
          ? invalid
          : undefined,
      disabled: property('disabled')?.value === true,
      value: typeof ax.value?.value === 'number' ? ax.value.value : undefined,
      orientation: orientationOf(property('orientation')?.value),
      valueMin: numberOf(property('valuemin')?.value),
      valueMax: numberOf(property('valuemax')?.value),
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

/** One node of the full accessibility tree, with its CDP properties by name and its children. */
export interface AxTreeNode {
  role: string;
  name: string;
  ignored: boolean;
  /** CDP properties by name, for example `orientation: 'vertical'`. */
  properties: Record<string, unknown>;
  children: AxTreeNode[];
}

/** An `AxTreeNode` and all its descendants, depth first. */
export const flattenAxTree = (node: AxTreeNode): AxTreeNode[] => [
  node,
  ...node.children.flatMap(flattenAxTree),
];

/**
 * The node of an element and everything below it in Chromium's full accessibility tree (CDP
 * `Accessibility.getFullAXTree`), found by the element's backend DOM node id. Ignored nodes are in
 * the tree with `ignored: true`, so a test can tell "ignored" from "absent", and walk the children of
 * an ignored wrapper. `axNode` reads one node and no subtree. Chromium only. Null when the element
 * has no node.
 */
export async function axSubtreeOf(page: Page, handle: ElementHandle): Promise<AxTreeNode | null> {
  const session: CDPSession = await page.context().newCDPSession(page);
  try {
    const slot = '__auAxTreeProbe';
    await handle.evaluate((element, key) => {
      (window as unknown as Record<string, unknown>)[key] = element;
    }, slot);
    const { result } = await session.send('Runtime.evaluate', { expression: `window.${slot}` });
    if (!result.objectId) throw new Error('Could not resolve the element in the browser.');
    const { node } = await session.send('DOM.describeNode', { objectId: result.objectId });
    await session.send('Runtime.releaseObject', { objectId: result.objectId });
    await session.send('Accessibility.enable');
    const { nodes } = (await session.send('Accessibility.getFullAXTree')) as {
      nodes: Array<CdpAxNode & { nodeId: string; childIds?: string[]; backendDOMNodeId?: number }>;
    };
    const byId = new Map(nodes.map((candidate) => [candidate.nodeId, candidate]));
    const build = (id: string): AxTreeNode => {
      const found = byId.get(id);
      return {
        role: text(found?.role) ?? '',
        name: text(found?.name) ?? '',
        ignored: found?.ignored === true,
        properties: Object.fromEntries(
          (found?.properties ?? []).map((property) => [property.name, property.value?.value]),
        ),
        children: (found?.childIds ?? []).map(build),
      };
    };
    const start = nodes.find((candidate) => candidate.backendDOMNodeId === node.backendNodeId);
    return start ? build(start.nodeId) : null;
  } finally {
    await handle.evaluate((_element, key) => {
      delete (window as unknown as Record<string, unknown>)[key];
    }, '__auAxTreeProbe');
    await session.detach();
  }
}
