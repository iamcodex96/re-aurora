/**
 * Validity flags for a control that has no native constraint target and whose
 * only constraint is "a selection is required", such as a radio group.
 */
export function requiredSelectionFlags(required: boolean, hasValue: boolean): ValidityStateFlags {
  return { valueMissing: required && !hasValue };
}
