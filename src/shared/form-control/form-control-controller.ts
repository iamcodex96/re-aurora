import { resolveValidationMessage } from './validation-message';

export type ConstraintTarget = HTMLElement & {
  readonly validity: ValidityState;
  readonly validationMessage: string;
};

export interface FormControlSnapshot {
  /** Value to submit; `null` = contribute nothing. A `FormData` submits several entries (segmented control). */
  value: string | FormData | null;
  /** Restore state passed as setFormValue's 2nd argument (checkables, multi-value controls). Omit for text controls. */
  state?: string | FormData;
  /** disabled || formDisabled */
  disabled: boolean;
  /** Barred from constraint validation (readonly text controls). */
  barred: boolean;
  /** invalid || error present */
  customInvalid: boolean;
  error?: string;
  invalidMessage?: string;
  target?: ConstraintTarget;
  /** Validity computed by the component when there is no native constraint target. Ignored when `target` is set. */
  computed?: { flags: ValidityStateFlags; anchor?: HTMLElement };
}

export interface FormControlSyncResult {
  /** undefined = leave the component's nativeInvalid unchanged. */
  nativeInvalid: boolean | undefined;
}

/**
 * Pushes a form control's value and validity into ElementInternals. It holds no
 * reactive state and never calls back into the component; the component owns
 * its `@State` and applies the returned result.
 */
export class FormControlController {
  constructor(private readonly getInternals: () => ElementInternals | undefined) {}

  sync(snapshot: FormControlSnapshot): FormControlSyncResult {
    const internals = this.getInternals();
    if (!internals) return { nativeInvalid: undefined };

    const value = snapshot.disabled ? null : snapshot.value;
    if (snapshot.state !== undefined) internals.setFormValue(value, snapshot.state);
    else internals.setFormValue(value);

    const { target } = snapshot;
    if (typeof internals.setValidity !== 'function') return { nativeInvalid: undefined };
    if (!target) {
      return snapshot.computed
        ? this.syncComputed(internals, snapshot, snapshot.computed)
        : { nativeInvalid: undefined };
    }

    // Disabled and barred (read-only) controls do not participate in constraint validation.
    if (snapshot.disabled || snapshot.barred) {
      internals.setValidity({});
      return { nativeInvalid: false };
    }

    const { validity } = target;

    if (snapshot.customInvalid) {
      internals.setValidity(
        {
          badInput: validity.badInput,
          customError: true,
          patternMismatch: validity.patternMismatch,
          rangeOverflow: validity.rangeOverflow,
          rangeUnderflow: validity.rangeUnderflow,
          stepMismatch: validity.stepMismatch,
          tooLong: validity.tooLong,
          tooShort: validity.tooShort,
          typeMismatch: validity.typeMismatch,
          valueMissing: validity.valueMissing,
        },
        resolveValidationMessage({
          ...(snapshot.error !== undefined && { error: snapshot.error }),
          nativeMessage: target.validationMessage,
          ...(snapshot.invalidMessage !== undefined && {
            invalidMessage: snapshot.invalidMessage,
          }),
        }),
        target,
      );
      return { nativeInvalid: false };
    }

    if (validity.valid) {
      internals.setValidity({});
      return { nativeInvalid: false };
    }

    internals.setValidity(validity, target.validationMessage, target);
    return { nativeInvalid: true };
  }

  /** Validity for controls without a native constraint target (see `FormControlSnapshot.computed`). */
  private syncComputed(
    internals: ElementInternals,
    snapshot: FormControlSnapshot,
    { flags, anchor }: NonNullable<FormControlSnapshot['computed']>,
  ): FormControlSyncResult {
    if (snapshot.disabled || snapshot.barred) {
      internals.setValidity({});
      return { nativeInvalid: false };
    }

    const anchorArguments: [HTMLElement] | [] = anchor ? [anchor] : [];

    if (snapshot.customInvalid) {
      internals.setValidity(
        { ...flags, customError: true },
        resolveValidationMessage({
          ...(snapshot.error !== undefined && { error: snapshot.error }),
          ...(snapshot.invalidMessage !== undefined && {
            invalidMessage: snapshot.invalidMessage,
          }),
        }),
        ...anchorArguments,
      );
      return { nativeInvalid: false };
    }

    if (!Object.values(flags).some(Boolean)) {
      internals.setValidity({});
      return { nativeInvalid: false };
    }

    internals.setValidity(
      flags,
      resolveValidationMessage({
        ...(snapshot.invalidMessage !== undefined && { invalidMessage: snapshot.invalidMessage }),
      }),
      ...anchorArguments,
    );
    return { nativeInvalid: true };
  }
}
