/** Stable semantic identifiers for Aurora's built-in icon collection. */
export const ICONS = {
  outline: {
    search: 'outline:search',
    plus: 'outline:plus',
    close: 'outline:close',
    check: 'outline:check',
    menu: 'outline:menu',
    settings: 'outline:settings',
    trash: 'outline:trash',
    edit: 'outline:edit',
    arrowLeft: 'outline:arrow-left',
    arrowRight: 'outline:arrow-right',
    info: 'outline:info',
    warning: 'outline:warning',
  },
} as const;

export type BuiltInIconName = {
  [Group in keyof typeof ICONS]: (typeof ICONS)[Group][keyof (typeof ICONS)[Group]];
}[keyof typeof ICONS];

/** Namespaced identifiers for application-provided icons. */
export type CustomIconName = `custom:${string}`;
export type IconName = BuiltInIconName | CustomIconName;

/** Shared size options for the au-icon primitive. */
export const ICON_SIZES = {
  small: 'small',
  medium: 'medium',
  large: 'large',
} as const;

export type IconSize = (typeof ICON_SIZES)[keyof typeof ICON_SIZES];

const iconSizeValues = new Set<string>(Object.values(ICON_SIZES));

export const isIconSize = (value: unknown): value is IconSize =>
  typeof value === 'string' && iconSizeValues.has(value);
