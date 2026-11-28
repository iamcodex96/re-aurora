/**
 * AC-8.OB7: `MotionPreferences` from `@re-code/flux/core` satisfies the structural
 * `VisibilityPolicy` of `shared/observers`, which imports neither Flux nor rxjs. A type-only import
 * of Flux is allowed in tests. Compiled by `npm run typecheck` (`tsconfig.test.json`).
 */
import type { MotionPreferences } from '@re-code/flux/core';
import type { VisibilityPolicy } from '../../src/shared/observers';

declare const preferences: MotionPreferences;

export const accepted: VisibilityPolicy = preferences;

declare const withoutState: { readonly snapshot: { readonly visible: boolean } };

// @ts-expect-error An object without `state$` is not a visibility policy.
export const rejected: VisibilityPolicy = withoutState;
