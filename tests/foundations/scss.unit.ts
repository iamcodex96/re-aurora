import { describe, expect, it } from 'vitest';
import { compile, compileString } from 'sass';

describe('Given Aurora Sass foundations', () => {
  it('When the public global stylesheet is compiled, Then it includes default semantic tokens and accessibility media overrides', () => {
    const result = compile('src/styles/global.scss', { style: 'expanded' });

    expect(result.css).toContain('--aurora-color-surface: #ffffff');
    expect(result.css).toContain('--aurora-font-family-sans: Inter');
    expect(result.css).toContain('--aurora-font-family: var(--aurora-font-family-sans, sans-serif)');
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

    expect(result.css).toContain('--aurora-font-family-sans: Inter');
    expect(result.css).toContain('--aurora-font-family-mono: ui-monospace');
    expect(result.css).toContain('--aurora-letter-spacing-tight: -0.025em');
    expect(result.css).toContain('--aurora-font-size-4xl: 2.25rem');
    expect(result.css).toContain('.font-sans');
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
});
