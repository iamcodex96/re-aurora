// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type ThemeModule = typeof import('../../src/foundations/themes/theme');

const THEME_ATTRIBUTE = 'data-aurora-theme';
const SCHEME_ATTRIBUTE = 'data-aurora-color-scheme';

let theme: ThemeModule;
let warn: ReturnType<typeof vi.spyOn>;

beforeEach(async () => {
  // The module keeps a per-document warn-once cache, so each test gets a fresh module.
  vi.resetModules();
  theme = await import('../../src/foundations/themes/theme');
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.removeAttribute(SCHEME_ATTRIBUTE);
  localStorage.clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

const root = document.documentElement;

describe('Given the theme mapping on the document root (spec phase5-step7, TH-D3)', () => {
  it('AC-7.THU1 When glass with the dark color scheme is applied, Then both attributes are written and the state is returned', () => {
    const result = theme.applyTheme({ theme: 'glass', colorScheme: 'dark' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('glass');
    expect(root.getAttribute(SCHEME_ATTRIBUTE)).toBe('dark');
    expect(result).toEqual({ theme: 'glass', colorScheme: 'dark' });
  });

  it('AC-7.THU1 When minimal is applied with the light color scheme or none, Then no color scheme attribute is written', () => {
    theme.applyTheme({ theme: 'minimal', colorScheme: 'dark' });
    const light = theme.applyTheme({ theme: 'minimal', colorScheme: 'light' });
    expect(root.hasAttribute(SCHEME_ATTRIBUTE)).toBe(false);
    expect(light).toEqual({ theme: 'minimal', colorScheme: null });

    theme.applyTheme({ theme: 'minimal', colorScheme: 'dark' });
    theme.applyTheme({ theme: 'minimal' });
    expect(root.hasAttribute(SCHEME_ATTRIBUTE)).toBe(false);
  });

  it('AC-7.THU1 When dark is applied with the dark color scheme, Then it leaves no color scheme attribute', () => {
    const result = theme.applyTheme({ theme: 'dark', colorScheme: 'dark' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
    expect(root.hasAttribute(SCHEME_ATTRIBUTE)).toBe(false);
    expect(result).toEqual({ theme: 'dark', colorScheme: null });
  });

  it('AC-7.THU1 When system is applied, Then both attributes are removed', () => {
    theme.applyTheme({ theme: 'glass', colorScheme: 'dark' });

    const result = theme.applyTheme({ theme: 'system' });

    expect(root.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
    expect(root.hasAttribute(SCHEME_ATTRIBUTE)).toBe(false);
    expect(result).toEqual({ theme: 'system', colorScheme: null });
  });

  it('AC-7.THU1 When the root carries attributes, Then readTheme reads them back, and an unknown value reads as system', () => {
    root.setAttribute(THEME_ATTRIBUTE, 'glass');
    root.setAttribute(SCHEME_ATTRIBUTE, 'dark');
    expect(theme.readTheme()).toEqual({ theme: 'glass', colorScheme: 'dark' });

    root.setAttribute(THEME_ATTRIBUTE, 'neon');
    root.setAttribute(SCHEME_ATTRIBUTE, 'purple');
    expect(theme.readTheme()).toEqual({ theme: 'system', colorScheme: null });
  });

  it('AC-7.THU1 When the exported constants are read, Then they list every theme, the system value and both color schemes', () => {
    expect(theme.THEME).toEqual({
      default: 'default',
      dark: 'dark',
      glass: 'glass',
      minimal: 'minimal',
    });
    expect(theme.THEME_SYSTEM).toBe('system');
    expect(theme.COLOR_SCHEME).toEqual({ light: 'light', dark: 'dark' });
  });
});

describe('Given the default theme and unknown themes (spec phase5-step7, TH-D3)', () => {
  it('AC-7.THU2 When default is applied on the root, Then data-aurora-theme is default, which forces the light theme', () => {
    const result = theme.applyTheme({ theme: 'default' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('default');
    expect(result).toEqual({ theme: 'default', colorScheme: null });
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.THU2 When default is applied on a div, Then the div has no theme attribute and one warning is logged', () => {
    const div = document.createElement('div');
    div.setAttribute(THEME_ATTRIBUTE, 'glass');
    div.setAttribute(SCHEME_ATTRIBUTE, 'dark');
    document.body.append(div);

    const result = theme.applyTheme({ theme: 'default' }, { target: div });
    theme.applyTheme({ theme: 'default' }, { target: div });

    expect(div.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
    expect(div.hasAttribute(SCHEME_ATTRIBUTE)).toBe(false);
    expect(result).toEqual({ theme: 'system', colorScheme: null });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('aurora-theme:default-subtree');
    div.remove();
  });

  it('AC-7.THU2 When an unknown theme is applied, Then nothing changes, one warning is logged and the current state is returned', () => {
    theme.applyTheme({ theme: 'glass', colorScheme: 'dark' });

    const result = theme.applyTheme({ theme: 'neon' } as unknown as { theme: 'glass' });
    theme.applyTheme({ theme: 'neon' } as unknown as { theme: 'glass' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('glass');
    expect(root.getAttribute(SCHEME_ATTRIBUTE)).toBe('dark');
    expect(result).toEqual({ theme: 'glass', colorScheme: 'dark' });
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain('neon');
  });

  it('AC-7.THU2 When a div target is themed, Then only the div changes and readTheme(div) reads it', () => {
    const div = document.createElement('div');

    const result = theme.applyTheme({ theme: 'glass', colorScheme: 'dark' }, { target: div });

    expect(div.getAttribute(THEME_ATTRIBUTE)).toBe('glass');
    expect(div.getAttribute(SCHEME_ATTRIBUTE)).toBe('dark');
    expect(root.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
    expect(result).toEqual({ theme: 'glass', colorScheme: 'dark' });
    expect(theme.readTheme(div)).toEqual(result);
  });
});

describe('Given persistence with a storage key (spec phase5-step7, TH-D4)', () => {
  it('AC-7.THU3 When a theme is applied with a storageKey, Then localStorage holds the normalized state as JSON', () => {
    theme.applyTheme({ theme: 'minimal' }, { storageKey: 'k' });

    expect(JSON.parse(localStorage.getItem('k') ?? 'null')).toEqual({
      theme: 'minimal',
      colorScheme: null,
    });
  });

  it('AC-7.THU3 When a theme is applied without a storageKey, Then nothing is stored', () => {
    theme.applyTheme({ theme: 'minimal' });

    expect(localStorage.length).toBe(0);
  });

  it('AC-7.THU3 When restoreTheme runs on a fresh document, Then the stored theme is applied', () => {
    localStorage.setItem('k', JSON.stringify({ theme: 'minimal', colorScheme: null }));

    const result = theme.restoreTheme({ storageKey: 'k' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('minimal');
    expect(result).toEqual({ theme: 'minimal', colorScheme: null });
  });

  it('AC-7.THU3 When a stored glass dark state is restored, Then both attributes are written', () => {
    localStorage.setItem('k', JSON.stringify({ theme: 'glass', colorScheme: 'dark' }));

    theme.restoreTheme({ storageKey: 'k' });

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('glass');
    expect(root.getAttribute(SCHEME_ATTRIBUTE)).toBe('dark');
  });

  it('AC-7.THU3 When storage holds corrupt JSON or an invalid theme, Then the fallback is applied', () => {
    localStorage.setItem('k', '{not json');
    expect(theme.restoreTheme({ storageKey: 'k' })).toEqual({ theme: 'system', colorScheme: null });

    localStorage.setItem('k', JSON.stringify({ theme: 'neon', colorScheme: null }));
    expect(
      theme.restoreTheme({ storageKey: 'k', fallback: { theme: 'dark', colorScheme: null } }),
    ).toEqual({ theme: 'dark', colorScheme: null });
    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('dark');

    localStorage.setItem('k', JSON.stringify({ theme: 'glass', colorScheme: 'purple' }));
    expect(theme.restoreTheme({ storageKey: 'k' })).toEqual({ theme: 'system', colorScheme: null });
    expect(root.hasAttribute(THEME_ATTRIBUTE)).toBe(false);
  });

  it('AC-7.THU3 When nothing is stored, Then the fallback is applied and nothing is written', () => {
    const result = theme.restoreTheme({
      storageKey: 'k',
      fallback: { theme: 'glass', colorScheme: 'dark' },
    });

    expect(result).toEqual({ theme: 'glass', colorScheme: 'dark' });
    expect(localStorage.getItem('k')).toBeNull();
  });

  it('AC-7.THU3 When localStorage.setItem throws, Then applyTheme still writes the attributes and does not throw', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    let result: unknown;
    expect(() => {
      result = theme.applyTheme({ theme: 'dark' }, { storageKey: 'k' });
    }).not.toThrow();

    expect(root.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
    expect(result).toEqual({ theme: 'dark', colorScheme: null });
    expect(warn).not.toHaveBeenCalled();
  });

  it('AC-7.THU3 When localStorage.getItem throws, Then restoreTheme applies the fallback and does not throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });

    expect(theme.restoreTheme({ storageKey: 'k' })).toEqual({
      theme: 'system',
      colorScheme: null,
    });
  });
});
