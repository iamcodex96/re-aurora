/** Stable semantic identifiers for Aurora's built-in icon collection. */
export const ICONS = {
  outline: {
    search: 'outline:search',
    plus: 'outline:plus',
    minus: 'outline:minus',
    close: 'outline:close',
    check: 'outline:check',
    menu: 'outline:menu',
    settings: 'outline:settings',
    trash: 'outline:trash',
    edit: 'outline:edit',
    arrowLeft: 'outline:arrow-left',
    arrowRight: 'outline:arrow-right',
    arrowUp: 'outline:arrow-up',
    arrowDown: 'outline:arrow-down',
    arrowUpRight: 'outline:arrow-up-right',
    chevronLeft: 'outline:chevron-left',
    chevronRight: 'outline:chevron-right',
    chevronUp: 'outline:chevron-up',
    chevronDown: 'outline:chevron-down',
    info: 'outline:info',
    warning: 'outline:warning',
    circleAlert: 'outline:circle-alert',
    circleCheck: 'outline:circle-check',
    circleX: 'outline:circle-x',
    circleQuestionMark: 'outline:circle-question-mark',
    user: 'outline:user',
    userRound: 'outline:user-round',
    users: 'outline:users',
    mail: 'outline:mail',
    phone: 'outline:phone',
    calendar: 'outline:calendar',
    calendarDays: 'outline:calendar-days',
    clock: 'outline:clock',
    home: 'outline:home',
    mapPin: 'outline:map-pin',
    globe: 'outline:globe',
    eye: 'outline:eye',
    eyeOff: 'outline:eye-off',
    lock: 'outline:lock',
    lockOpen: 'outline:lock-open',
    filter: 'outline:filter',
    copy: 'outline:copy',
    download: 'outline:download',
    upload: 'outline:upload',
    externalLink: 'outline:external-link',
    ellipsis: 'outline:ellipsis',
    ellipsisVertical: 'outline:ellipsis-vertical',
    refreshCw: 'outline:refresh-cw',
    heart: 'outline:heart',
    star: 'outline:star',
    bell: 'outline:bell',
    shieldCheck: 'outline:shield-check',
    fileText: 'outline:file-text',
    send: 'outline:send',
    logOut: 'outline:log-out',
    bookmark: 'outline:bookmark',
    zap: 'outline:zap',
    activity: 'outline:activity',
    sun: 'outline:sun',
    moon: 'outline:moon',
    loaderCircle: 'outline:loader-circle',
    creditCard: 'outline:credit-card',
    package: 'outline:package',
    chartNoAxesCombined: 'outline:chart-no-axes-combined',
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
