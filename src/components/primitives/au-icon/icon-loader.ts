import { isPlainObject } from '../../../integrations/basics';
import { getRegisteredIcon, registerIcons } from '../../../foundations/icons/icon-registry';
import { getIconAutoloadHook } from '../../../foundations/icons/icon-autoload-hook';
import { normalizeIconSlug } from '../../../foundations/icons/icon-slug';
import type {
  IconDefinition,
  IconNode,
  IconRegistration,
} from '../../../foundations/icons/icon.types';
import { CORE_ICON_IMPORTERS } from './core-icons';

interface LucideIconData {
  readonly name: string;
  readonly node: readonly unknown[];
  readonly size?: number;
  readonly width?: number;
  readonly height?: number;
}

interface LoadedIcon {
  readonly name: string;
  readonly data: IconDefinition;
}

const iconLoadPromises = new Map<string, Promise<LoadedIcon>>();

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
 * The importer for a slug that is not registered yet (spec IC-D1): Aurora's core icons first, then the
 * opt-in autoload hook, which is read at each resolution so that removing it takes effect at once.
 */
function findImporter(slug: string): (() => Promise<unknown>) | undefined {
  if (Object.prototype.hasOwnProperty.call(CORE_ICON_IMPORTERS, slug))
    return CORE_ICON_IMPORTERS[slug];
  return getIconAutoloadHook()?.resolve(slug);
}

/**
 * Load one Lucide icon on demand and register it once resolved. The registry wins, then the core icon
 * importers, then the autoload hook (`enableIconAutoload()`); with none of them it resolves `undefined`.
 * Icon SVG data stays in individual async chunks. Explicit consumer registrations always take
 * precedence over an in-flight lazy load.
 */
export async function loadBuiltInIcon(identifier: string): Promise<IconDefinition | undefined> {
  const name = normalizeIconSlug(identifier);
  if (!name) return undefined;

  const registered = getRegisteredIcon(name);
  if (registered) return registered;

  let loadPromise = iconLoadPromises.get(name);
  if (!loadPromise) {
    const importer = findImporter(name);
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
  if (!getRegisteredIcon(name)) registerIcons(registration as IconRegistration);

  return getRegisteredIcon(name);
}
