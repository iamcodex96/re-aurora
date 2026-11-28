/**
 * AC-8.CE4: the generated `GlobalComponents` augmentation types the `au-*` tags for Vue's language
 * tools. It is compiled by `npm run typecheck` (`tsconfig.test.json`) against a local `vue` stub
 * (`vue-stub.d.ts`). `scripts/generate-vue-types.mjs --typecheck` writes the generated file this
 * imports (the same text as `dist/types/vue.d.ts`, with the import of the Stencil types pointing at
 * `src/components.d.ts`, so that a cold checkout can typecheck before it builds).
 */
import type { GlobalComponents } from 'vue';
import type { AuTabChangeDetail } from '../../src/components/navigation/au-tabs/au-tabs.types';
import type {} from './generated/vue-global-components.generated';

type Props<Tag extends keyof GlobalComponents> = InstanceType<GlobalComponents[Tag]>['$props'];

// The handler that a Vue template binds with `@au-tab-change`, typed as in `components.d.ts`.
export const onTabChange: Props<'au-tabs'> = {
  onAuTabChange: (event) => {
    const detail: AuTabChangeDetail = event.detail;
    void detail;
  },
};

// The attributes of the component are typed too.
export const orientation: Props<'au-tabs'> = { orientation: 'vertical' };

// @ts-expect-error An unknown prop is a type error.
export const unknownProp: Props<'au-tabs'> = { nope: true };

// @ts-expect-error A value of the wrong type is a type error.
export const wrongValue: Props<'au-tabs'> = { orientation: 'diagonal' };

// @ts-expect-error A tag that does not exist is not in GlobalComponents.
export type Missing = GlobalComponents['au-nope'];
