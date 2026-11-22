import { describe, expect, it } from 'vitest';
import {
  DEFAULT_VALIDATION_MESSAGE,
  resolveValidationMessage,
} from '../../../src/shared/form-control';

describe('Given resolveValidationMessage', () => {
  it('AC-3.1 When error, nativeMessage and invalidMessage are all set, Then the error wins', () => {
    expect(resolveValidationMessage({ error: 'E', nativeMessage: 'N', invalidMessage: 'I' })).toBe(
      'E',
    );
  });

  it('AC-3.2 When error is blank, Then the native message wins over invalidMessage', () => {
    expect(resolveValidationMessage({ error: '  ', nativeMessage: 'N', invalidMessage: 'I' })).toBe(
      'N',
    );
  });

  it('AC-3.3 When error and native message are empty, Then the trimmed invalidMessage is used', () => {
    expect(
      resolveValidationMessage({
        error: '',
        nativeMessage: '',
        invalidMessage: ' Bitte prüfen. ',
      }),
    ).toBe('Bitte prüfen.');
  });

  it('AC-3.4 When all three are empty or whitespace, Then the default message is returned', () => {
    expect(resolveValidationMessage({ error: ' ', nativeMessage: '', invalidMessage: '\n' })).toBe(
      'Please check this field.',
    );
    expect(resolveValidationMessage({})).toBe(DEFAULT_VALIDATION_MESSAGE);
    expect(DEFAULT_VALIDATION_MESSAGE).toBe('Please check this field.');
  });

  it('AC-3.1 When error is set, Then it is trimmed', () => {
    expect(resolveValidationMessage({ error: ' E ' })).toBe('E');
  });
});
