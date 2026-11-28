import { isPlainObject } from '../../integrations/basics/index.js';
import { normalizeIconName } from './icon.constants.js';
import { normalizeIconSlug } from './icon-slug.js';
import type {
  IconAttributeValue,
  IconDefinition,
  IconNode,
  IconRegistration,
} from './icon.types.js';

interface IconRegistryState {
  readonly icons: Map<string, IconDefinition>;
  readonly listeners: Set<() => void>;
}

const REGISTRY_KEY = Symbol.for('@re-code/aurora/icon-registry/v1');
const customIconIdentifierPattern = /^custom:[a-z0-9]+(?:-[a-z0-9]+)*$/;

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

function normalizeRegistryName(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  if (customIconIdentifierPattern.test(value)) return value;
  // A syntax check, so the registry (and `au-icon`) never loads the names list. A slug that is not a
  // Lucide icon simply has nothing registered under it, and `isValidIconIdentifier` stays list-backed.
  return normalizeIconSlug(value);
}

function isIconAttributeValue(value: unknown): value is IconAttributeValue {
  return (
    value === undefined ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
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
  if (!isPlainObject(attributes)) return false;
  if (!Object.values(attributes).every(isIconAttributeValue)) return false;
  return (
    value.length !== 3 ||
    (Array.isArray(children) && children.every((child) => isIconNode(child, depth + 1, counter)))
  );
}

function isIconDefinition(value: unknown): value is IconDefinition {
  if (!isPlainObject(value)) return false;
  const candidate = value as {
    name?: unknown;
    node?: unknown;
    size?: unknown;
    width?: unknown;
    height?: unknown;
    variant?: unknown;
  };

  if (
    (candidate.name !== undefined && typeof candidate.name !== 'string') ||
    (candidate.variant !== undefined &&
      candidate.variant !== 'outline' &&
      candidate.variant !== 'filled') ||
    !Array.isArray(candidate.node) ||
    candidate.node.length === 0
  )
    return false;

  const isPositiveDimension = (dimension: unknown): boolean =>
    dimension === undefined ||
    (typeof dimension === 'number' && Number.isFinite(dimension) && dimension > 0);
  if (
    !isPositiveDimension(candidate.size) ||
    !isPositiveDimension(candidate.width) ||
    !isPositiveDimension(candidate.height)
  )
    return false;
  if ((candidate.width === undefined) !== (candidate.height === undefined)) return false;

  const counter = { count: 0 };
  return candidate.node.every((node) => isIconNode(node, 0, counter));
}

function notifyRegistryChange(state: IconRegistryState): void {
  for (const listener of state.listeners) listener();
}

function isIconRegistration(value: unknown): value is IconRegistration {
  if (!isPlainObject(value)) return false;
  const candidate = value as { name?: unknown; data?: unknown };
  return normalizeRegistryName(candidate.name) !== undefined && isIconDefinition(candidate.data);
}

/** Register definitions explicitly imported by the consumer or loaded by the Lucide adapter. */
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
    const normalizedName = normalizeRegistryName(registration.name);
    if (!normalizedName || state.icons.get(normalizedName) === registration.data) continue;
    state.icons.set(normalizedName, registration.data);
    changed = true;
  }
  if (changed) notifyRegistryChange(state);
}

/** Remove registered icons, useful for micro-frontend and test teardown. */
export function unregisterIcons(...names: string[]): void {
  const state = getRegistryState();
  let changed = false;
  for (const name of names) {
    const normalizedName = normalizeRegistryName(name);
    if (normalizedName) changed = state.icons.delete(normalizedName) || changed;
  }
  if (changed) notifyRegistryChange(state);
}

/** Internal lookup shared by every compiled copy of the icon component. */
export function getRegisteredIcon(name: string): IconDefinition | undefined {
  const normalizedName = normalizeRegistryName(name);
  return normalizedName ? getRegistryState().icons.get(normalizedName) : undefined;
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

/** Public helper for consumers that need to validate an identifier before registration. */
export function isValidIconIdentifier(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    (normalizeIconName(value) !== undefined || customIconIdentifierPattern.test(value))
  );
}
