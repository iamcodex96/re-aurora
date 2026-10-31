import type { IconAttributeValue, IconDefinition, IconNode, IconRegistration } from './icon.types.js';

interface IconRegistryState {
  readonly icons: Map<string, IconDefinition>;
  readonly listeners: Set<() => void>;
}

const REGISTRY_KEY = Symbol.for('@re-code/aurora/icon-registry/v1');

interface RegistryGlobal {
  [key: symbol]: IconRegistryState | undefined;
}

function getRegistryState(): IconRegistryState {
  const scope = globalThis as typeof globalThis & RegistryGlobal;
  const current = scope[REGISTRY_KEY];
  if (current) return current;

  const state: IconRegistryState = {
    icons: new Map<string, IconDefinition>(),
    listeners: new Set<() => void>(),
  };
  scope[REGISTRY_KEY] = state;
  return state;
}

const iconIdentifierPattern = /^[a-z][a-z0-9-]*:[a-z][a-z0-9-]*$/;

const allowedNodeTags = new Set([
  'path',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'rect',
  'g',
]);

const MAX_ICON_NODE_DEPTH = 32;
const MAX_ICON_NODE_COUNT = 512;

function isIconAttributeValue(value: unknown): value is IconAttributeValue {
  return value === undefined || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean';
}

function isIconNode(
  value: unknown,
  depth = 0,
  counter: { count: number } = { count: 0 },
): value is IconNode {
  if (depth > MAX_ICON_NODE_DEPTH || counter.count >= MAX_ICON_NODE_COUNT) return false;
  counter.count += 1;
  if (!Array.isArray(value) || (value.length !== 2 && value.length !== 3)) return false;

  const [tagName, attributes, children] = value;
  if (typeof tagName !== 'string' || !allowedNodeTags.has(tagName)) return false;
  if (typeof attributes !== 'object' || attributes === null || Array.isArray(attributes)) return false;

  const hasOnlyPrimitiveAttributes = Object.values(attributes).every(isIconAttributeValue);
  if (!hasOnlyPrimitiveAttributes) return false;

  // Lucide supports both flat [tag, attributes] nodes and recursive
  // [tag, attributes, children] nodes. Validate every nested level.
  if (value.length === 3) {
    return Array.isArray(children) && children.every((child) => isIconNode(child, depth + 1, counter));
  }

  return true;
}

function isIconDefinition(value: unknown): value is IconDefinition {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as {
    name?: unknown;
    node?: unknown;
    size?: unknown;
    width?: unknown;
    height?: unknown;
  };
  if (
    (candidate.name !== undefined && typeof candidate.name !== 'string') ||
    !Array.isArray(candidate.node) ||
    candidate.node.length === 0
  ) {
    return false;
  }

  const isPositiveDimension = (dimension: unknown): boolean =>
    dimension === undefined || (typeof dimension === 'number' && Number.isFinite(dimension) && dimension > 0);
  if (!isPositiveDimension(candidate.size) || !isPositiveDimension(candidate.width) || !isPositiveDimension(candidate.height)) {
    return false;
  }
  if ((candidate.width === undefined) !== (candidate.height === undefined)) return false;

  const counter = { count: 0 };
  return candidate.node.every((node) => isIconNode(node, 0, counter));
}

function notifyRegistryChange(state: IconRegistryState): void {
  for (const listener of state.listeners) listener();
}

/** Register only the icon definitions explicitly imported by the consumer. */
function isIconRegistration(value: unknown): value is IconRegistration {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as { name?: unknown; data?: unknown };
  return typeof candidate.name === 'string' &&
    iconIdentifierPattern.test(candidate.name) &&
    isIconDefinition(candidate.data);
}

export function registerIcons(...registrations: IconRegistration[]): void {
  for (const registration of registrations) {
    if (!isIconRegistration(registration)) {
      const candidate = registration as unknown as { name?: unknown } | null;
      const name = typeof candidate?.name === 'string' ? candidate.name : '<unknown>';
      throw new TypeError(`Invalid Aurora icon registration: '${name}'.`);
    }
  }

  const state = getRegistryState();
  let changed = false;
  for (const registration of registrations) {
    if (state.icons.get(registration.name) === registration.data) continue;
    state.icons.set(registration.name, registration.data);
    changed = true;
  }
  if (changed) notifyRegistryChange(state);
}

/** Remove registered icons, useful for micro-frontend and test teardown. */
export function unregisterIcons(...names: string[]): void {
  const state = getRegistryState();
  let changed = false;
  for (const name of names) changed = state.icons.delete(name) || changed;
  if (changed) notifyRegistryChange(state);
}

/** Internal lookup shared by every compiled copy of the icon component. */
export function getRegisteredIcon(name: string): IconDefinition | undefined {
  return getRegistryState().icons.get(name);
}

/** Subscribe to icon registration changes. Returns an idempotent disposer. */
export function subscribeToIconRegistry(listener: () => void): () => void {
  const listeners = getRegistryState().listeners;
  listeners.add(listener);
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    listeners.delete(listener);
  };
}
