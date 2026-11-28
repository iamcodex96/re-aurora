/**
 * Theme service (spec phase5-step7, section 7.2): the mapping and persistence rules of Aurora's
 * theme attributes, `data-aurora-theme` and `data-aurora-color-scheme`. It defines no element, holds
 * no state, loads no stylesheet (`glass` and `minimal` still need their CSS), and does not touch
 * `document` at import time, so it is safe to import on a server.
 *
 * This file is published as plain ESM (`@re-code/aurora/theme`), where a relative runtime import
 * without a file extension does not resolve in Node, so it imports nothing.
 */
export const THEME = {
  default: 'default',
  dark: 'dark',
  glass: 'glass',
  minimal: 'minimal',
} as const;

/** The value that removes the theme attributes, so the default theme follows `prefers-color-scheme`. */
export const THEME_SYSTEM = 'system' as const;

export const COLOR_SCHEME = {
  light: 'light',
  dark: 'dark',
} as const;

export type Theme = (typeof THEME)[keyof typeof THEME];
export type ColorScheme = (typeof COLOR_SCHEME)[keyof typeof COLOR_SCHEME];

export interface ThemeState {
  theme: Theme | typeof THEME_SYSTEM;
  colorScheme: ColorScheme | null;
}

/** What `applyTheme` accepts: `colorScheme` may be left out. */
export interface ThemeInput {
  theme: Theme | typeof THEME_SYSTEM;
  colorScheme?: ColorScheme | null;
}

export interface ThemeOptions {
  /** The element that carries the attributes. Defaults to `document.documentElement`. */
  target?: Element;
  /** Stores the resulting state in `localStorage` under this key. */
  storageKey?: string;
}

export interface RestoreThemeOptions {
  storageKey: string;
  target?: Element;
  /** Applied when nothing valid is stored. Defaults to `{ theme: 'system', colorScheme: null }`. */
  fallback?: ThemeInput;
}

const THEME_ATTRIBUTE = 'data-aurora-theme';
const SCHEME_ATTRIBUTE = 'data-aurora-color-scheme';
const SYSTEM_STATE: ThemeState = { theme: THEME_SYSTEM, colorScheme: null };

const themes = new Set<string>(Object.values(THEME));
const isTheme = (value: unknown): value is Theme => typeof value === 'string' && themes.has(value);
const isColorScheme = (value: unknown): value is ColorScheme =>
  value === COLOR_SCHEME.light || value === COLOR_SCHEME.dark;

const warned = new WeakMap<Document, Set<string>>();

function warnOnce(doc: Document, key: string, message: string): void {
  let keys = warned.get(doc);
  if (!keys) {
    keys = new Set();
    warned.set(doc, keys);
  }
  if (keys.has(key)) return;
  keys.add(key);
  console.warn(`[${key}] ${message}`);
}

function targetOf(target: Element | undefined): Element | undefined {
  if (target) return target;
  return typeof document === 'undefined' ? undefined : document.documentElement;
}

/** The state written on `target`, or the system state when it has no (valid) attributes. */
export function readTheme(target?: Element): ThemeState {
  const element = targetOf(target);
  if (!element) return { ...SYSTEM_STATE };
  const theme = element.getAttribute(THEME_ATTRIBUTE);
  if (!isTheme(theme)) return { ...SYSTEM_STATE };
  return {
    theme,
    colorScheme: element.getAttribute(SCHEME_ATTRIBUTE) === COLOR_SCHEME.dark ? 'dark' : null,
  };
}

function storageOf(element: Element): Storage | undefined {
  try {
    return element.ownerDocument.defaultView?.localStorage;
  } catch {
    // Reading the property itself throws when storage is blocked.
    return undefined;
  }
}

/**
 * Writes the theme attributes on `target` (default: the document root) and returns the resulting
 * state, as `readTheme(target)` reads it back.
 *
 * - `system` removes both attributes: the default theme follows `prefers-color-scheme`.
 * - `default` writes `default`, which on the root forces the light theme (the automatic dark rule
 *   matches only a root without the attribute). On any other element it cannot undo a dark
 *   ancestor, so the attributes are removed instead, with one warning per document.
 * - `dark` writes `dark` and no color scheme. `glass` and `minimal` write
 *   `data-aurora-color-scheme="dark"` only when `colorScheme` is `dark`.
 * - An unknown theme changes nothing, logs one warning and returns the current state.
 *
 * With `storageKey` the resulting state is stored as JSON in `localStorage`; a blocked or full
 * storage is ignored silently. Without a document it does nothing and returns the system state.
 */
export function applyTheme(state: ThemeInput, options: ThemeOptions = {}): ThemeState {
  const element = targetOf(options.target);
  if (!element) return { ...SYSTEM_STATE };
  const doc = element.ownerDocument;
  const { theme, colorScheme } = state;

  if (theme === THEME_SYSTEM) {
    element.removeAttribute(THEME_ATTRIBUTE);
    element.removeAttribute(SCHEME_ATTRIBUTE);
  } else if (!isTheme(theme)) {
    warnOnce(
      doc,
      'aurora-theme:unknown',
      `Unknown theme ${JSON.stringify(theme)}; nothing changed. Use "default", "dark", "glass", "minimal" or "system".`,
    );
    return readTheme(element);
  } else if (theme === THEME.default && element !== doc.documentElement) {
    element.removeAttribute(THEME_ATTRIBUTE);
    element.removeAttribute(SCHEME_ATTRIBUTE);
    warnOnce(
      doc,
      'aurora-theme:default-subtree',
      '"default" cannot reset tokens inherited from a dark ancestor, so the theme attributes were removed from this element. Use "default" on the document root, or "system" here.',
    );
  } else {
    element.setAttribute(THEME_ATTRIBUTE, theme);
    if ((theme === THEME.glass || theme === THEME.minimal) && colorScheme === COLOR_SCHEME.dark) {
      element.setAttribute(SCHEME_ATTRIBUTE, COLOR_SCHEME.dark);
    } else {
      element.removeAttribute(SCHEME_ATTRIBUTE);
    }
  }

  const result = readTheme(element);
  if (options.storageKey !== undefined) {
    try {
      storageOf(element)?.setItem(options.storageKey, JSON.stringify(result));
    } catch {
      // Blocked, full or unavailable storage: the theme is applied, it just is not remembered.
    }
  }
  return result;
}

/** A stored value, validated into a state, or `undefined` when it is missing or invalid. */
function parseStored(raw: string | null): ThemeInput | undefined {
  if (raw === null) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  const { theme, colorScheme } = parsed as { theme?: unknown; colorScheme?: unknown };
  if (theme !== THEME_SYSTEM && !isTheme(theme)) return undefined;
  if (colorScheme !== undefined && colorScheme !== null && !isColorScheme(colorScheme)) {
    return undefined;
  }
  return { theme, colorScheme: colorScheme ?? null };
}

/**
 * Reads the state stored under `storageKey`, validates it and applies it. When nothing valid is
 * stored it applies `fallback` (default `system`). It never writes to storage, so it can run in an
 * inline script before first paint. There is no cross-tab sync.
 */
export function restoreTheme(options: RestoreThemeOptions): ThemeState {
  const element = targetOf(options.target);
  if (!element) return { ...SYSTEM_STATE };
  let raw: string | null = null;
  try {
    raw = storageOf(element)?.getItem(options.storageKey) ?? null;
  } catch {
    raw = null;
  }
  const stored = parseStored(raw);
  const applied = stored ?? options.fallback ?? SYSTEM_STATE;
  return applyTheme(applied, { target: element });
}
