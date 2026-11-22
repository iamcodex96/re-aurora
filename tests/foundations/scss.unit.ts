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
