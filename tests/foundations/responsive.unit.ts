import { describe, expect, it } from 'vitest';
import { compileString } from 'sass';
import tokens from '../../src/foundations/tokens/tokens.json';
import { BREAKPOINTS, SPACING_SCALE } from '../../src/foundations/tokens/tokens.generated.mjs';
import {
  BREAKPOINTS as PUBLIC_BREAKPOINTS,
  SPACING_SCALE as PUBLIC_SPACING_SCALE,
} from '../../src/index';

describe('Given Aurora responsive foundations', () => {
  it('When the breakpoint tokens are generated, Then they follow the Bootstrap 5 mobile-first scale', () => {
    expect(PUBLIC_BREAKPOINTS).toEqual(BREAKPOINTS);
    expect(BREAKPOINTS).toEqual(tokens.breakpoints);
    expect(BREAKPOINTS).toEqual({
      xs: 0,
      sm: '576px',
      md: '768px',
      lg: '992px',
      xl: '1200px',
      xxl: '1400px',
    });
    expect(Object.isFrozen(BREAKPOINTS)).toBe(true);
  });

  it('When the numeric spacing scale is generated, Then it exposes Bootstrap-style steps without replacing semantic presets', () => {
    expect(PUBLIC_SPACING_SCALE).toEqual(SPACING_SCALE);
    expect(SPACING_SCALE).toEqual(tokens.spacingScale);
    expect(SPACING_SCALE['0']).toBe('0');
    expect(SPACING_SCALE['1']).toBe('0.25rem');
    expect(SPACING_SCALE['2']).toBe('0.5rem');
    expect(SPACING_SCALE['3']).toBe('1rem');
    expect(SPACING_SCALE['5']).toBe('3rem');
    expect(SPACING_SCALE['10']).toBe('5.5rem');
    expect(Object.isFrozen(SPACING_SCALE)).toBe(true);
  });

  it('When responsive utility CSS is generated, Then spacing and layout classes use Bootstrap breakpoint infixes', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora;
        @include aurora.emit-runtime-properties();
        @include aurora.generate-all-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('.p-6');
    expect(result.css).toContain('.w-25');
    expect(result.css).toContain('.h-100');
    expect(result.css).toContain('.pl-2');
    expect(result.css).toContain('.ps-2');
    expect(result.css).toContain('.px-10');
    expect(result.css).toContain('.m-6');
    expect(result.css).toContain('.mx-auto');
    expect(result.css).toContain('.gap-3');
    expect(result.css).toContain('.d-none');
    expect(result.css).toContain('.d-flex');
    expect(result.css).toContain('.flex-column');
    expect(result.css).toContain('.flex-grow-1');
    expect(result.css).toContain('.justify-content-between');
    expect(result.css).toContain('.align-items-center');
    expect(result.css).toContain('.position-relative');
    expect(result.css).toContain('.top-0');
    expect(result.css).toContain('.start-0');
    expect(result.css).toContain('.bg-surface');
    expect(result.css).toContain('.text-primary');
    expect(result.css).toContain('.text-center');
    expect(result.css).toContain('.fw-bold');
    expect(result.css).toContain('.text-truncate');
    expect(result.css).toContain('.rounded-pill');
    expect(result.css).toContain('.rounded-0');
    expect(result.css).toContain('.rounded-2');
    expect(result.css).toContain('.shadow');
    expect(result.css).toContain('.shadow-lg');

    expect(result.css).toContain('@media (min-width: 576px)');
    expect(result.css).toContain('.p-sm-6');
    expect(result.css).toContain('.pl-md-2');
    expect(result.css).toContain('.px-lg-10');
    expect(result.css).toContain('.m-xl-6');
    expect(result.css).toContain('.d-md-none');
    expect(result.css).toContain('.d-lg-flex');
    expect(result.css).toContain('.justify-content-xl-between');
    expect(result.css).toContain('.flex-md-grow-1');
    expect(result.css).toContain('.flex-lg-shrink-0');
    expect(result.css).toContain('.bg-md-surface');
    expect(result.css).toContain('.position-lg-fixed');
    expect(result.css).toContain('.start-md-0');
    expect(result.css).toContain('.w-md-50');
    expect(result.css).toContain('.text-xxl-center');
    expect(result.css).toContain('.fw-lg-bold');
    expect(result.css).toContain('.rounded-xl-pill');
    expect(result.css).toContain('.col-md-6');
    expect(result.css).toContain('--aurora-breakpoint-md: 768px');
    expect(result.css).toContain('--aurora-spacing-scale-10: 5.5rem');
  });

  it('When breakpoint mixins are used, Then up, down, between and only target the expected ranges', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora;
        @include aurora.media-breakpoint-up(md) { .up { display: block; } }
        @include aurora.media-breakpoint-down(md) { .down { display: block; } }
        @include aurora.media-breakpoint-between(sm, lg) { .between { display: block; } }
        @include aurora.media-breakpoint-only(xl) { .only { display: block; } }
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('@media (min-width: 768px)');
    expect(result.css).toContain('@media (max-width: 991.98px)');
    expect(result.css).toContain('@media (min-width: 576px) and (max-width: 1199.98px)');
    expect(result.css).toContain('@media (min-width: 1200px) and (max-width: 1399.98px)');
  });

  it('When a consumer overrides the breakpoint map, Then responsive utilities use the override', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora with (
          $breakpoints: (xs: 0, sm: 600px, md: 800px)
        );
        @include aurora.generate-all-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('@media (min-width: 600px)');
    expect(result.css).toContain('@media (min-width: 800px)');
    expect(result.css).toContain('.p-sm-6');
    expect(result.css).not.toContain('@media (min-width: 576px)');
    expect(result.css).not.toContain('.p-lg-6');
  });

  it('When the dedicated Sass subpaths are imported, Then responsive, color and positioning mixins are public', () => {
    const responsive = compileString(
      `
        @use "src/scss/responsive" as responsive with (
          $breakpoints: (xs: 0, md: 800px)
        );
        .sample { display: block; }
        @include responsive.media-breakpoint-up(md) {
          .sample { display: grid; }
        }
      `,
      { loadPaths: [process.cwd()] },
    );
    expect(responsive.css).toContain('@media (min-width: 800px)');

    const colors = compileString(
      `
        @use "src/scss/utilities/colors" as colors;
        @include colors.generate-color-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );
    expect(colors.css).toContain('.bg-surface');

    const positioning = compileString(
      `
        @use "src/scss/utilities/positioning" as positioning;
        @include positioning.generate-positioning-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );
    expect(positioning.css).toContain('.position-relative');
    expect(positioning.css).toContain('.start-0');
  });

  it('When the Bootstrap grid utilities are generated, Then columns respond at the matching breakpoint', () => {
    const result = compileString(
      `
        @use "src/scss" as aurora;
        @include aurora.generate-all-utilities();
      `,
      { loadPaths: [process.cwd()] },
    );

    expect(result.css).toContain('.row');
    expect(result.css).toContain('.col');
    expect(result.css).toContain('.col-6');
    expect(result.css).toContain('.col-md-6');
    expect(result.css).toContain('.row-cols-lg-3 > *');
  });
});
