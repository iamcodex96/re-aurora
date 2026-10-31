import { describe, expect, it } from 'vitest';
import { compile, compileString } from 'sass';

describe('Given Aurora Sass foundations', () => {

  it('When the public global stylesheet is compiled, Then it includes default semantic tokens and accessibility media overrides', () => {
    const result = compile('src/styles/global.scss', { style: 'expanded' });

    expect(result.css).toContain('--aurora-color-surface: #ffffff');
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
