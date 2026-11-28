import { readFileSync } from 'node:fs';
import postcss, { type AtRule, type Container, type Rule } from 'postcss';
import { compile } from 'sass';
import { describe, expect, it } from 'vitest';

/**
 * Themes with their own character (docs/specs/phase5-themes-identity.md, AC-T1 to AC-T7).
 * The theme stylesheets are compiled and the custom properties resolved per theme, color scheme and
 * transparency preference, with a small cascade (no browser).
 */
interface Variant {
  name: string;
  theme: string | null;
  scheme: 'dark' | null;
  reducedTransparency?: boolean;
}

const VARIANTS: Variant[] = [
  { name: 'default', theme: null, scheme: null },
  { name: 'dark', theme: 'dark', scheme: null },
  { name: 'glass', theme: 'glass', scheme: null },
  { name: 'glass dark', theme: 'glass', scheme: 'dark' },
  { name: 'minimal', theme: 'minimal', scheme: null },
  { name: 'minimal dark', theme: 'minimal', scheme: 'dark' },
  { name: 'glass reduced', theme: 'glass', scheme: null, reducedTransparency: true },
  { name: 'glass dark reduced', theme: 'glass', scheme: 'dark', reducedTransparency: true },
];

const SHEETS = [
  'src/styles/global.scss',
  'src/styles/themes/glass.scss',
  'src/styles/themes/minimal.scss',
];
const roots = SHEETS.map((path) => postcss.parse(compile(path, { style: 'expanded' }).css));

/** Whether `selector` (one comma-separated part) applies to the variant. */
function matches(selector: string, variant: Variant): boolean {
  const normal = selector.trim();
  if (normal.includes(':not(')) return false;
  const themes = [...normal.matchAll(/\[data-aurora-theme=['"]?([\w-]+)['"]?\]/g)].map((m) => m[1]);
  const schemes = [...normal.matchAll(/\[data-aurora-color-scheme=['"]?([\w-]+)['"]?\]/g)].map(
    (m) => m[1],
  );
  if (themes.some((theme) => theme !== variant.theme)) return false;
  if (schemes.some((scheme) => scheme !== variant.scheme)) return false;
  return true;
}

function collect(container: Container, variant: Variant, out: Map<string, string>): void {
  container.each((node) => {
    if (node.type === 'rule') {
      const rule = node as Rule;
      if (!rule.selectors.some((selector) => matches(selector, variant))) return;
      rule.each((decl) => {
        if (decl.type === 'decl' && decl.prop.startsWith('--aurora-')) {
          out.set(decl.prop, decl.value);
        }
      });
    } else if (node.type === 'atrule') {
      const atRule = node as AtRule;
      if (atRule.name !== 'media') return;
      if (atRule.params.includes('prefers-reduced-transparency')) {
        if (variant.reducedTransparency) collect(atRule, variant, out);
      }
    }
  });
}

/** Resolve the custom properties of a variant; later sources and later rules win. */
function resolve(variant: Variant): Map<string, string> {
  const out = new Map<string, string>();
  for (const root of roots) collect(root, variant, out);
  // The reduced transparency rules must win over the plain theme rules of the same specificity.
  if (variant.reducedTransparency) {
    for (const root of roots) {
      root.walkAtRules('media', (atRule) => {
        if (atRule.params.includes('prefers-reduced-transparency')) collect(atRule, variant, out);
      });
    }
  }
  return out;
}

const variant = (name: string): Variant => VARIANTS.find((v) => v.name === name) as Variant;
const token = (name: string, key: string): string => resolve(variant(name)).get(key) ?? '';

type Rgba = [number, number, number, number];

function parseColor(value: string): Rgba {
  const hex = value.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const short = hex[1] ?? '';
    const digits = short.length === 3 ? [...short].map((c) => c + c).join('') : short;
    return [0, 2, 4].map((i) => parseInt(digits.slice(i, i + 2), 16)).concat(1) as Rgba;
  }
  const rgb = value.match(/rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)(?:\s*[/,]\s*([\d.]+)(%?))?\s*\)/);
  if (rgb) {
    let alpha = rgb[4] === undefined ? 1 : Number(rgb[4]);
    if (rgb[5] === '%') alpha /= 100;
    return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3]), alpha];
  }
  throw new Error(`Cannot parse the color ${value}`);
}

const over = (top: Rgba, bottom: Rgba, alphaScale = 1): Rgba => {
  const alpha = top[3] * alphaScale;
  return [...([0, 1, 2] as const).map((i) => top[i] * alpha + bottom[i] * (1 - alpha)), 1] as Rgba;
};

const luminance = ([r, g, b]: Rgba): number => {
  const linear = (c: number): number => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
};

const contrast = (a: Rgba, b: Rgba): number => {
  const [la, lb] = [luminance(a), luminance(b)];
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
};

/** Every color the surface can sit on: the canvas and each color stop of the canvas effect. */
function backdrops(name: string): Rgba[] {
  const canvas = parseColor(token(name, '--aurora-color-canvas'));
  const effect = token(name, '--aurora-effect-canvas');
  const stops = [...effect.matchAll(/#[0-9a-f]{3,6}\b|rgba?\([^)]*\)/gi)].map((m) =>
    over(parseColor(m[0]), canvas),
  );
  return [canvas, ...stops];
}

describe('Given the glass theme (spec phase5-themes-identity)', () => {
  it.each(['glass', 'glass dark'])(
    'AC-T1 When %s is resolved, Then the backdrop blurs at least 20px and saturates; reduced transparency removes it',
    (name) => {
      const backdrop = token(name, '--aurora-effect-surface-backdrop');
      const blur = backdrop.match(/blur\((\d+(?:\.\d+)?)px\)/);
      expect(blur, backdrop).not.toBeNull();
      expect(Number(blur?.[1])).toBeGreaterThanOrEqual(20);
      expect(backdrop).toContain('saturate(');
      expect(token(`${name} reduced`, '--aurora-effect-surface-backdrop')).toBe('none');
    },
  );

  it.each(['glass', 'glass dark'])(
    'AC-T3 When %s is resolved, Then the overlay alpha lets the blur show and reduced transparency makes it opaque',
    (name) => {
      const alpha = Number(token(name, '--aurora-effect-overlay-alpha'));
      expect(alpha).toBeGreaterThanOrEqual(0.7);
      expect(alpha).toBeLessThanOrEqual(0.95);
      expect(token(`${name} reduced`, '--aurora-effect-overlay-alpha')).toBe('1');
    },
  );

  it.each(['glass', 'glass dark'])(
    'AC-T2 When %s is resolved, Then the canvas effect has at least three gradients',
    (name) => {
      const effect = token(name, '--aurora-effect-canvas');
      expect(effect.match(/radial-gradient\(/g)?.length ?? 0).toBeGreaterThanOrEqual(3);
    },
  );

  it.each(['glass', 'glass dark'])(
    'AC-T4 When %s is resolved, Then every shadow token has an inset highlight',
    (name) => {
      for (const size of ['sm', 'md', 'lg']) {
        expect(token(name, `--aurora-shadow-${size}`)).toContain('inset');
      }
    },
  );
});

describe('Given the dark theme', () => {
  it('AC-T2 When dark is resolved, Then it has a canvas glow', () => {
    expect(token('dark', '--aurora-effect-canvas')).toContain('radial-gradient(');
  });

  it('AC-T4 When dark is resolved, Then its shadows exist and are strong enough to show on a dark canvas', () => {
    for (const size of ['sm', 'md', 'lg']) {
      const shadow = token('dark', `--aurora-shadow-${size}`);
      expect(shadow, size).not.toBe('');
      expect(shadow, size).not.toBe('none');
      const alphas = [...shadow.matchAll(/rgb\([^)]*\/\s*(\d+)%\)/g)].map((m) => Number(m[1]));
      expect(Math.max(...alphas), size).toBeGreaterThanOrEqual(40);
    }
  });
});

describe('Given the default and minimal themes', () => {
  it.each(['default', 'minimal', 'minimal dark'])(
    'AC-T2 AC-T3 When %s is resolved, Then it has no canvas effect, no blur and opaque overlays',
    (name) => {
      expect(token(name, '--aurora-effect-canvas') || 'none').toBe('none');
      expect(token(name, '--aurora-effect-surface-backdrop')).toBe('none');
      expect(token(name, '--aurora-effect-overlay-alpha') || '1').toBe('1');
    },
  );

  it.each(['minimal', 'minimal dark'])(
    'AC-T5 When %s is resolved, Then it has square corners, no shadows, an ink border and a canvas apart from the surface',
    (name) => {
      for (const size of ['sm', 'md', 'lg']) {
        expect(token(name, `--aurora-radius-${size}`)).toBe('0');
        expect(token(name, `--aurora-shadow-${size}`)).toBe('none');
      }
      const canvas = parseColor(token(name, '--aurora-color-canvas'));
      const border = parseColor(token(name, '--aurora-color-border'));
      expect(contrast(border, canvas)).toBeGreaterThanOrEqual(7);
      expect(token(name, '--aurora-color-canvas')).not.toBe(token(name, '--aurora-color-surface'));
    },
  );
});

describe('Given every theme, color scheme and transparency preference', () => {
  const FOREGROUNDS = [
    '--aurora-color-text',
    '--aurora-color-text-muted',
    '--aurora-color-primary',
    '--aurora-color-danger',
    '--aurora-color-success',
    '--aurora-color-warning',
    '--aurora-color-info',
  ];

  it.each(VARIANTS.map((v) => v.name))(
    'AC-T6 When %s is resolved, Then foreground tokens reach AA on the surface over the worst backdrop, for surfaces and overlays',
    (name) => {
      const surface = parseColor(token(name, '--aurora-color-surface'));
      const overlayAlpha = Number(token(name, '--aurora-effect-overlay-alpha') || '1');
      const failures: string[] = [];
      for (const bottom of backdrops(name)) {
        // A surface keeps its own alpha; an overlay uses the surface channels at the overlay alpha.
        const surfaces = [
          over(surface, bottom),
          over([...surface.slice(0, 3), 1] as Rgba, bottom, overlayAlpha),
        ];
        for (const base of surfaces) {
          for (const key of FOREGROUNDS) {
            const ratio = contrast(parseColor(token(name, key)), base);
            if (ratio < 4.5) failures.push(`${key} ${ratio.toFixed(2)} on ${base.map(Math.round)}`);
          }
          const primary = parseColor(token(name, '--aurora-color-primary'));
          const onPrimary = parseColor(token(name, '--aurora-color-primary-contrast'));
          const ratio = contrast(onPrimary, primary);
          if (ratio < 4.5) failures.push(`primary-contrast ${ratio.toFixed(2)}`);
        }
      }
      expect(failures).toEqual([]);
    },
  );
});

describe('Given the component sources', () => {
  const SOURCES = [
    'src/components/overlays/au-dialog/au-dialog.scss',
    'src/components/overlays/au-popover/au-popover.scss',
    'src/components/overlays/au-menu/au-menu.scss',
    'src/components/forms/au-combobox/au-combobox.scss',
    'src/components/navigation/au-navbar/au-navbar.scss',
    'src/components/navigation/au-sidebar-nav/au-sidebar-nav.scss',
    'src/components/feedback/au-toast/au-toast.scss',
    'src/components/data-display/au-card/au-card.scss',
  ];

  it.each(SOURCES)(
    'AC-T7 When %s is read, Then it applies the backdrop token with a fallback',
    (path) => {
      const source = readFileSync(path, 'utf8');
      expect(source).toMatch(/backdrop-filter:[^;]*--aurora-effect-(surface|glass)-backdrop/);
      expect(source).toMatch(/-webkit-backdrop-filter:/);
    },
  );
});
