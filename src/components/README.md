# Stencil component source root

`src/components` is the compiler-owned source root for decorated Stencil components. Keep the DDD domain as the first child directory (`actions/`, `forms/`, etc.); shared building blocks live under `primitives/` and each public custom element in its own directory.

The component directory contains its `<tag>.tsx`, `<tag>.scss`, types, constants, tests, Storybook stories, documentation, and public source entrypoint. The `@Component()` implementation must remain under `src/components/**`; files under `src/domains/` are architecture metadata and documentation only.

`stencil.config.ts` explicitly sets `srcDir: 'src'`. The package root `src/index.ts` is reserved for utilities and tokens; it must not re-export decorated components. Stencil's `dist-custom-elements` output generates individual component modules.

Storybook uses `@storybook/web-components-vite` and Lit stories. Do not configure `@storybook/react-vite` or import React: Aurora's `.tsx` component files are Stencil TSX, not React components.
