import { describe, expect, it, vi } from 'vitest';
import {
  FormControlController,
  type ConstraintTarget,
  type FormControlSnapshot,
} from '../../../src/shared/form-control';

const FLAGS = [
  'badInput',
  'customError',
  'patternMismatch',
  'rangeOverflow',
  'rangeUnderflow',
  'stepMismatch',
  'tooLong',
  'tooShort',
  'typeMismatch',
  'valueMissing',
] as const;

function fakeInternals() {
  return { setFormValue: vi.fn(), setValidity: vi.fn() };
}

function asInternals(fake: ReturnType<typeof fakeInternals>): ElementInternals {
  return fake as unknown as ElementInternals;
}

function fakeTarget(overrides: Partial<Record<(typeof FLAGS)[number] | 'valid', boolean>> = {}) {
  const validity = {
    badInput: false,
    customError: false,
    patternMismatch: false,
    rangeOverflow: false,
    rangeUnderflow: false,
    stepMismatch: false,
    tooLong: false,
    tooShort: false,
    typeMismatch: false,
    valueMissing: false,
    valid: true,
    ...overrides,
  };
  return { validity, validationMessage: 'Native message' } as unknown as ConstraintTarget;
}

function snapshot(overrides: Partial<FormControlSnapshot> = {}): FormControlSnapshot {
  return {
    value: 'v',
    disabled: false,
    barred: false,
    customInvalid: false,
    target: fakeTarget(),
    ...overrides,
  };
}

describe('Given FormControlController', () => {
  it('AC-2.6 When the getter returns undefined, Then sync returns an undefined nativeInvalid and does not throw', () => {
    const controller = new FormControlController(() => undefined);
    expect(controller.sync(snapshot())).toEqual({ nativeInvalid: undefined });
  });

  it('AC-2.7 When disabled, Then it submits null, clears validity and reports not natively invalid', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));

    const result = controller.sync(snapshot({ disabled: true }));

    expect(internals.setFormValue).toHaveBeenCalledWith(null);
    expect(internals.setValidity).toHaveBeenCalledWith({});
    expect(result).toEqual({ nativeInvalid: false });
  });

  it('AC-2.8 When barred, Then the value is submitted, validity is cleared and the result is false', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));

    const result = controller.sync(snapshot({ barred: true }));

    expect(internals.setFormValue).toHaveBeenCalledWith('v');
    expect(internals.setValidity).toHaveBeenCalledWith({});
    expect(result).toEqual({ nativeInvalid: false });
  });

  it('AC-2.9 When customInvalid with an error, Then customError is set with native flags, the message and the target anchor', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));
    const target = fakeTarget({ valid: false, valueMissing: true });

    const result = controller.sync(snapshot({ customInvalid: true, error: 'Bad', target }));

    const expectedFlags = Object.fromEntries(
      FLAGS.map((flag) => [flag, flag === 'customError' ? true : target.validity[flag]]),
    );
    expect(internals.setValidity).toHaveBeenCalledTimes(1);
    expect(internals.setValidity).toHaveBeenCalledWith(expectedFlags, 'Bad', target);
    expect(result).toEqual({ nativeInvalid: false });
  });

  it('AC-2.10 When the target is natively invalid, Then its validity, message and anchor are forwarded and the result is true', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));
    const target = fakeTarget({ valid: false, valueMissing: true });

    const result = controller.sync(snapshot({ target }));

    expect(internals.setValidity).toHaveBeenCalledWith(
      target.validity,
      target.validationMessage,
      target,
    );
    expect(result).toEqual({ nativeInvalid: true });
  });

  it('AC-2.11 When the snapshot has a restore state, Then setFormValue receives the value and the state', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));

    controller.sync(snapshot({ value: 'yes', state: 'checked' }));

    expect(internals.setFormValue).toHaveBeenCalledWith('yes', 'checked');
  });

  it('AC-2.11 When disabled with a restore state, Then the value is null and the state is kept', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));

    controller.sync(snapshot({ disabled: true, value: 'yes', state: 'checked' }));

    expect(internals.setFormValue).toHaveBeenCalledWith(null, 'checked');
  });

  it('AC-2.6 When there is no target or setValidity, Then the value is set and nativeInvalid stays undefined', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));
    const withoutTarget = snapshot();
    delete withoutTarget.target;

    expect(controller.sync(withoutTarget)).toEqual({ nativeInvalid: undefined });
    expect(internals.setFormValue).toHaveBeenCalledWith('v');
    expect(internals.setValidity).not.toHaveBeenCalled();

    const bare = { setFormValue: vi.fn() } as unknown as ElementInternals;
    expect(new FormControlController(() => bare).sync(snapshot())).toEqual({
      nativeInvalid: undefined,
    });
  });

  it('AC-2.9 When customInvalid without an error, Then the native message and then the default message are used', () => {
    const internals = fakeInternals();
    const controller = new FormControlController(() => asInternals(internals));

    controller.sync(snapshot({ customInvalid: true }));
    expect(internals.setValidity.mock.calls[0]?.[1]).toBe('Native message');

    const silent = { validity: fakeTarget().validity, validationMessage: '' } as ConstraintTarget;
    controller.sync(snapshot({ customInvalid: true, target: silent }));
    expect(internals.setValidity.mock.calls[1]?.[1]).toBe('Please check this field.');
  });
});
