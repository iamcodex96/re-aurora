import { describe, expect, it } from 'vitest';
import { compile, compileString } from 'sass';

describe('Given Aurora Sass foundations', () => {
  it('When the public global stylesheet is compiled, Then it includes default semantic tokens and accessibility media overrides', () => {
    const result = compile('src/styles/global.scss', { style: 'expanded' });

    expect(result.css).toContain('--aurora-color-surface: #ffffff');
    expect(result.css).toContain('--aurora-font-family-sans: Lato');
    expect(result.css).toContain('--aurora-font-family-heading: Montserrat');
    expect(result.css).toContain('--aurora-font-family-description: Lato');
    expect(result.css).toContain('--aurora-font-family-small: Lato');
    expect(result.css).toContain(
      '--aurora-font-family: var(--aurora-font-family-body, var(--aurora-font-family-sans, sans-serif))',
    );
    expect(result.css).toContain('--aurora-motion-duration-long: 1000ms');
    expect(result.css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(result.css).toContain('@media (forced-colors: active)');
    expect(result.css).toContain('--aurora-color-surface: Canvas !important');
    expect(result.css).toContain('--aurora-color-text: CanvasText !important');
  });
  it('When spacing utilities are generated, Then they consume runtime CSS custom properties', () => {
    const result = compileString(
      `
        @use "src/scss/index" as aurora;
        @include aurora.emit-runtime-properties();
        @include aurora.generate-spacing-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('--aurora-spacing-medium: 1rem');
    expect(result.css).toContain('--aurora-spacing-extra-small: 0.25rem');
    expect(result.css).toContain('.p-xs');
    expect(result.css).toContain('.p-m');
    expect(result.css).toContain('padding: var(--aurora-spacing-medium, 1rem)');
  });

  it('When sizing utilities are generated, Then width and maximum dimensions use the same configurable scale', () => {
    const result = compileString(
      `
        @use "src/scss/index" as aurora;
        @include aurora.emit-runtime-properties();
        @include aurora.generate-sizing-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('.w-md');
    expect(result.css).toContain('.max-w-md');
    expect(result.css).toContain('.max-h-md');
    expect(result.css).toContain('max-width: var(--aurora-size-md, 32rem)');
  });

  it('When typography tokens and utilities are generated, Then all font properties come from the centralized typography map', () => {
    const result = compileString(
      `
        @use "sass:map";
        @use "src/scss" as aurora;
        @include aurora.emit-runtime-properties();
        @include aurora.generate-typography-utilities();
        $sizes: map.get(aurora.$typography, sizes);
        .typography-contract { font-size: map.get($sizes, md); }
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('--aurora-font-family-sans: Lato');
    expect(result.css).toContain('--aurora-font-family-heading: Montserrat');
    expect(result.css).toContain('--aurora-font-family-description: Lato');
    expect(result.css).toContain('--aurora-font-family-small: Lato');
    expect(result.css).toContain('--aurora-font-family-mono: ui-monospace');
    expect(result.css).toContain('--aurora-letter-spacing-tight: -0.025em');
    expect(result.css).toContain('--aurora-font-size-4xl: 2.25rem');
    expect(result.css).toContain('.font-sans');
    expect(result.css).toContain('.font-heading');
    expect(result.css).toContain('.font-description');
    expect(result.css).toContain('.font-small');
    expect(result.css).toContain('.font-mono');
    expect(result.css).toContain('.text-3xl');
    expect(result.css).toContain('.text-4xl');
    expect(result.css).toContain('.tracking-tight');
    expect(result.css).toContain('.tracking-wide');
    expect(result.css).toContain('.typography-contract {\n  font-size: 1rem;\n}');
  });

  it('When a consumer overrides a legacy typography scale, Then the aggregate typography map and utilities stay aligned', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora with (
          $font-sizes: (md: 1.125rem)
        );
        @include aurora.emit-runtime-properties();
        @include aurora.generate-typography-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('--aurora-font-size-md: 1.125rem');
    expect(result.css).toContain('font-size: var(--aurora-font-size-md, 1.125rem)');
  });

  it('When a project overrides a Sass scale, Then the emitted tokens and utilities use the override', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora with (
          $spacing: (small: 6px, medium: 20px)
        );
        @include aurora.emit-runtime-properties();
        @include aurora.generate-spacing-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('--aurora-spacing-medium: 20px');
    expect(result.css).toContain('padding: var(--aurora-spacing-medium, 20px)');
  });
  it('When semantic constants are forwarded to Sass, Then component vocabulary is available from one public namespace', () => {
    const result = compileString(
      `
        @use "sass:map";
        @use "src/scss" as aurora;
        .constant-contract {
          size: map.get(aurora.$size, medium);
          padding: map.get(aurora.$padding, small);
          margin: map.get(aurora.$margin, auto);
          gap: map.get(aurora.$gap, large);
          alignment: map.get(aurora.$alignment, center);
          justification: map.get(aurora.$justification, between);
          orientation: map.get(aurora.$orientation, vertical);
          position: map.get(aurora.$position, sticky);
          placement: map.get(aurora.$placement, top);
          color: map.get(aurora.$color, secondary);
          radius: map.get(aurora.$radius, full);
          elevation: map.get(aurora.$elevation, high);
        }
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('size: "medium"');
    expect(result.css).toContain('padding: "small"');
    expect(result.css).toContain('margin: "auto"');
    expect(result.css).toContain('gap: "large"');
    expect(result.css).toContain('alignment: "center"');
    expect(result.css).toContain('justification: "space-between"');
    expect(result.css).toContain('orientation: "vertical"');
    expect(result.css).toContain('position: "sticky"');
    expect(result.css).toContain('placement: "top"');
    expect(result.css).toContain('color: "secondary"');
    expect(result.css).toContain('radius: "pill"');
    expect(result.css).toContain('elevation: "lg"');
  });

  it('When border utilities are generated, Then Bootstrap-compatible widths, styles, sides and responsive variants share the canonical token maps', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora;
        @include aurora.emit-runtime-properties();
        @include aurora.generate-all-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('--aurora-border-width-1: 1px');
    expect(result.css).toContain('--aurora-border-style-dashed: dashed');
    expect(result.css).toContain('.border {');
    expect(result.css).toContain('.border-2 {');
    expect(result.css).toContain('.border-top {');
    expect(result.css).toContain('.border-start {');
    expect(result.css).toContain('.border-dashed {');
    expect(result.css).toContain('.border-md-3 {');
    expect(result.css).toContain('.border-md-top-0 {');
    expect(result.css).toContain('.border-md-dashed {');
    expect(result.css).toContain('.rounded-lg {');
  });

  it('When interaction mixins are included, Then focus and disabled states use themeable shared properties', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora;
        .keyboard-action { @include aurora.focus-visible; }
        .disabled-control { @include aurora.disabled-state; }
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('.keyboard-action:focus-visible');
    expect(result.css).toContain(
      'outline: var(--aurora-focus-ring-width, 2px) solid var(--aurora-focus-ring-color',
    );
    expect(result.css).toContain('outline-offset: var(--aurora-focus-ring-offset, 2px)');
    expect(result.css).toContain('cursor: var(--aurora-disabled-cursor, not-allowed)');
    expect(result.css).toContain('opacity: var(--aurora-disabled-opacity, 0.58)');
  });
});

/** Splits expanded CSS into its top-level rules, and the rules inside a single `@media` block. */
function splitTopLevel(css: string): string[] {
  const chunks: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < css.length; index += 1) {
    const char = css[index];
    if (char === '{') depth += 1;
    if (char === '}') {
      depth -= 1;
      if (depth === 0) {
        chunks.push(css.slice(start, index + 1).trim());
        start = index + 1;
      }
    }
  }
  return chunks.filter(Boolean);
}

function ruleSet(css: string): { base: string[]; media: string[][] } {
  const base: string[] = [];
  const media: string[][] = [];
  for (const chunk of splitTopLevel(css)) {
    if (chunk.startsWith('@media')) {
      media.push(splitTopLevel(chunk.slice(chunk.indexOf('{') + 1, chunk.lastIndexOf('}'))));
    } else {
      base.push(chunk);
    }
  }
  return { base, media };
}

function compileUtilities(include: string): string {
  return compileString(`@use "src/scss/index" as aurora;\n${include}`, {
    loadPaths: [process.cwd()],
  }).css;
}

describe('Given the Aurora utilities Sass API (Step 8 section 9)', () => {
  it('AC-8.UT1 Given a family and breakpoint selection, When generate-utilities is compiled, Then every rule occurs byte-identically in the full output, no rule of another family occurs, and every base rule precedes the single @media block', () => {
    const full = compileUtilities('@include aurora.generate-utilities();');
    const selected = compileUtilities(
      '@include aurora.generate-utilities($families: (spacing, flex), $breakpoints: (md: 768px));',
    );
    const fullRules = new Set([
      ...ruleSet(full).base,
      ...ruleSet(full).media.flatMap((rules) => rules),
    ]);
    const { base, media } = ruleSet(selected);
    const variants = media[0] ?? [];

    expect(base.length).toBeGreaterThan(0);
    expect(media).toHaveLength(1);
    // Every rule of the selection appears byte-identically in the full output.
    for (const rule of [...base, ...variants]) expect(fullRules.has(rule)).toBe(true);
    // The selection is exactly the two families' base rules, then their md variants.
    const spacingBase = ruleSet(compileUtilities('@include aurora.generate-spacing-utilities();'));
    const flexBase = ruleSet(compileUtilities('@include aurora.generate-flex-utilities();'));
    expect(base).toEqual([...spacingBase.base, ...flexBase.base]);
    const spacingMd = ruleSet(
      compileUtilities('@include aurora.generate-spacing-utilities($breakpoint: md);'),
    );
    const flexMd = ruleSet(
      compileUtilities('@include aurora.generate-flex-utilities($breakpoint: md);'),
    );
    // The variants sit inside @media, so compare without indentation.
    const unindent = (rules: string[]) => rules.map((rule) => rule.replace(/\n\s+/g, '\n'));
    expect(unindent(variants)).toEqual(unindent([...spacingMd.base, ...flexMd.base]));
    // No rule of another family occurs (sizing and grid are not selected).
    const foreign = [
      ...ruleSet(compileUtilities('@include aurora.generate-sizing-utilities();')).base,
      ...ruleSet(compileUtilities('@include aurora.generate-grid-utilities();')).base,
    ];
    const selectedRules = new Set(unindent([...base, ...variants]));
    for (const rule of unindent(foreign)) expect(selectedRules.has(rule)).toBe(false);
    // Base rules precede the single @media block in the raw text.
    expect(selected.lastIndexOf('}\n\n@media')).toBeGreaterThan(selected.indexOf('.p-1 {'));
    expect(selected.indexOf('@media')).toBeGreaterThan(selected.lastIndexOf('.d-flex {'));
    expect(selected.match(/@media/g)).toHaveLength(1);
  });

  it('AC-8.UT2 Given an empty breakpoint map or an unknown family, When it is compiled, Then base only is emitted, or compilation fails naming the family', () => {
    const baseOnly = compileUtilities('@include aurora.generate-utilities($breakpoints: ());');

    expect(baseOnly).toContain('.d-flex');
    expect(baseOnly).not.toContain('@media');
    expect(() =>
      compileUtilities('@include aurora.generate-utilities($families: (nope));'),
    ).toThrow(/Unknown utility famil(y|ies).*nope/s);
  });

  it('AC-8.UT3 Given a layer name, When it is compiled, Then the whole output is one @layer block, and by default there is no @layer', () => {
    const layered = compileUtilities(
      '@include aurora.generate-utilities($families: (flex), $layer: aurora-utilities);',
    );
    const plain = compileUtilities('@include aurora.generate-utilities($families: (flex));');

    expect(splitTopLevel(layered)).toHaveLength(1);
    expect(layered.startsWith('@layer aurora-utilities {')).toBe(true);
    expect(layered).toContain('.d-flex');
    expect(layered).toContain('@media');
    expect(plain).not.toContain('@layer');
  });

  it('AC-8.UT4 Given generate-all-utilities and generate-utilities, When both are compiled, Then the CSS is byte-identical', () => {
    const all = compileUtilities('@include aurora.generate-all-utilities();');
    const generated = compileUtilities('@include aurora.generate-utilities();');

    expect(generated.length).toBeGreaterThan(300000);
    expect(generated).toBe(all);
  });
});
