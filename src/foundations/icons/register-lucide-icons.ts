import type { LucideIconData } from '@lucide/icons';
import { registerIcons } from './icon-registry.js';
import type { IconDefinition, IconNode, IconRegistration } from './icon.types.js';

/**
 * Register Lucide icon data under its own `name`. Import the data from the typed root entry, so that a
 * bundler keeps only the icons that are imported:
 *
 * ```ts
 * import { Play } from '@lucide/icons';
 * registerLucideIcons(Play);
 * ```
 *
 * Every argument is validated before any is registered. Data without a string `name`, or with invalid
 * nodes, throws `TypeError` (as `registerIcons` does), and nothing is registered.
 */
export function registerLucideIcons(...icons: LucideIconData[]): void {
  const registrations = icons.map((icon): IconRegistration => {
    const candidate = icon as { name?: unknown; node?: unknown } | null | undefined;
    if (typeof candidate?.name !== 'string' || candidate.name.length === 0)
      throw new TypeError('Invalid Lucide icon: it needs a string `name`.');
    const data: IconDefinition = {
      name: icon.name as string,
      variant: 'outline',
      node: icon.node as IconNode[],
      ...(icon.size !== undefined ? { size: icon.size } : {}),
      ...(icon.width !== undefined ? { width: icon.width } : {}),
      ...(icon.height !== undefined ? { height: icon.height } : {}),
    };
    return { name: candidate.name as IconRegistration['name'], data };
  });
  registerIcons(...registrations);
}
