import { isPlainObject } from '../../../integrations/basics';
import { lucideDynamicIconImports } from '@lucide/icons/dynamic';
import { getRegisteredIcon, registerIcons } from '../../../foundations/icons/icon-registry';
import { normalizeIconName } from '../../../foundations/icons/icon.constants';
import type { BuiltInIconName } from '../../../foundations/icons/icon.constants';
import type {
  IconDefinition,
  IconNode,
  IconRegistration,
} from '../../../foundations/icons/icon.types';

interface LucideIconData {
  readonly name: string;
  readonly node: readonly unknown[];
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
}

const iconLoadPromises = new Map<BuiltInIconName, Promise<IconRegistration>>();

function isLucideIconData(value: unknown): value is LucideIconData {
  if (!isPlainObject(value)) return false;

  const candidate = value as { name?: unknown; node?: unknown };
  return typeof candidate.name === 'string' && Array.isArray(candidate.node);
}

/**
 * Dynamic imports resolve to a module namespace. Lucide exposes the icon data
 * as that module's default export, rather than on the namespace itself.
 */
function getLucideIconData(module: unknown): LucideIconData {
  if (!isPlainObject(module) || !('default' in module)) {
    throw new TypeError('Lucide dynamic import did not expose a default icon export.');
  }

  const source = module.default;
  if (!isLucideIconData(source)) {
    throw new TypeError('Lucide dynamic import returned an invalid icon definition.');
  }

  return source;
}

function toIconDefinition(source: LucideIconData): IconDefinition {
  return {
    name: source.name,
    variant: 'outline',
    node: source.node as IconNode[],
    ...(source.size !== undefined ? { size: source.size } : {}),
    ...(source.width !== undefined ? { width: source.width } : {}),
    ...(source.height !== undefined ? { height: source.height } : {}),
  };
}

/**
 * Load one Lucide icon on demand and register it once resolved.
 * The dynamic map contains import functions; icon SVG data remains in individual async chunks.
 * Explicit consumer registrations always take precedence over an in-flight lazy load.
 */
export async function loadBuiltInIcon(identifier: string): Promise<IconDefinition | undefined> {
  const name = normalizeIconName(identifier);
  if (!name) return undefined;

  const registered = getRegisteredIcon(name);
  if (registered) return registered;

  let loadPromise = iconLoadPromises.get(name);
  if (!loadPromise) {
    const importer = lucideDynamicIconImports[name];
    if (!importer) return undefined;

    loadPromise = importer()
      .then((module) => ({ name, data: toIconDefinition(getLucideIconData(module)) }))
      .catch((error: unknown) => {
        iconLoadPromises.delete(name);
        throw error;
      });
    iconLoadPromises.set(name, loadPromise);
  }

  const registration = await loadPromise;
  if (!getRegisteredIcon(name)) registerIcons(registration);

  return getRegisteredIcon(name);
}
