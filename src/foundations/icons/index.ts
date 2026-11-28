export {
  ICONS,
  ICON_SIZES,
  normalizeIconName,
  isBuiltInIconName,
  isIconSize,
} from './icon.constants.js';
export type {
  BuiltInIconName,
  CustomIconName,
  IconName,
  IconSize,
  LegacyIconName,
} from './icon.constants.js';
export {
  registerIcons,
  unregisterIcons,
  getRegisteredIcon,
  subscribeToIconRegistry,
  isValidIconIdentifier,
} from './icon-registry.js';
export { registerLucideIcons } from './register-lucide-icons.js';
export type {
  IconAttributeValue,
  IconDefinition,
  IconNode,
  IconRegistration,
  IconVariant,
} from './icon.types.js';
