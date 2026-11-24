# au-accordion-item

One item of an [`au-accordion`](../au-accordion/README.md): a native `<details>` with a real heading in its summary, a chevron and a height animation. It also works on its own, as a styled disclosure with no single mode.

```html
<au-accordion-item heading-level="3" open>
  <span slot="heading">What is Aurora?</span>
  <p>A themeable Web Components library.</p>
</au-accordion-item>
```

```ts
import '@re-code/aurora/data-display/au-accordion-item';
```

Properties (`open`, `disabled`, `heading-level`), the `heading` slot, parts, custom properties and the `au-toggle` event are documented in the [`au-accordion` README](../au-accordion/README.md). Contract and acceptance criteria: [`docs/specs/phase5-step6-accordion.md`](../../../../docs/specs/phase5-step6-accordion.md).
