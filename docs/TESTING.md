# Testing strategy

## Test layers

- **Unit (`*.unit.ts`):** pure functions, token generation and Sass compilation behavior. Use Vitest with Node environment.
- **Component (`*.spec.tsx`):** Stencil rendering, properties, events, slots, state and Shadow DOM behavior. Use `@stencil/vitest` with the Stencil environment.
- **Browser/E2E (`tests/e2e`):** actual browser behavior, CSS inheritance, theme switching, keyboard/focus workflows and consumer integration. Use Playwright Test.
- **Accessibility:** run `@axe-core/playwright` against meaningful rendered states, then supplement with manual keyboard and screen-reader checks.
- **Architecture:** `npm run check:architecture` enforces domain and layer boundaries.

## Naming convention

Prefer Given/When/Then structure:

```ts
describe('Given au-button', () => {
  it('When disabled, Then it cannot be activated', async () => {
    // Arrange, act, assert.
  });
});
```

For Stencil component specs, import `render`, `h` and assertions from `@stencil/vitest`; for pure unit tests, import from `vitest`. Keep tests close to the feature. Do not use snapshots as a substitute for assertions about behavior. Visual snapshots should be added only for stable, representative states.

A future component spec follows this pattern:

```tsx
import { describe, expect, h, it, render } from '@stencil/vitest';

describe('Given au-button', () => {
  it('When rendered with a label, Then it exposes the accessible name', async () => {
    const { root } = await render(<au-button>Save</au-button>);
    expect(root).toHaveTextContent('Save');
  });
});
```

## Commands

- `npm test` — unit and component projects.
- `npm run test:watch` — watch mode.
- `npm run test:e2e` — Chromium browser suite.
- `npm run test:e2e:cross-browser` — Chromium, Firefox and WebKit suite after installing all three browsers.
- `npm run check` — lint, typecheck, token generation, architecture, unit/component tests and package verification. `npm run format` and `npm run format:check` are separate formatting commands.

The browser suite validates the foundation story and the first component workflows: native button semantics, component-owned loading state, CSS Custom Property overrides through Shadow DOM, native label association, and serious/critical axe findings. Component-specific browser coverage grows with the component catalogue.

### Storybook component registration

Storybook imports the generated `dist/components/<tag>.js` custom-element modules through `.storybook/register-components.mjs`. This intentionally registers only components with stories instead of loading the full Stencil lazy loader. The `dist-custom-elements` target uses `auto-define-custom-elements`, so importing a component module defines that custom element and its Stencil-managed dependencies. `npm run build:lib` verifies that every currently documented component has both its JS module and declarations before Storybook starts.

Component JavaScript is emitted to `dist/components/<tag>.js`; component declarations are emitted separately to `dist/types/components/<tag>/<tag>.d.ts`. Keep package export maps aligned with these distinct output directories.
