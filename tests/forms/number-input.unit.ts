import { describe, expect, it } from 'vitest';
import { stepNumber } from '../../src/components/forms/internal/number-input';

describe('Given stepNumber (spec phase5-step7, NI-D3)', () => {
  it('AC-7.NIU1 When the value is empty, Then it starts from 0, or from min when min is above 0 (and stays there)', () => {
    expect(stepNumber({ value: '', direction: 'up', step: 1 })).toBe(1);
    expect(stepNumber({ value: '', direction: 'up', min: 5 })).toBe(5);
    expect(stepNumber({ value: '', direction: 'down', min: 5 })).toBe(5);
    expect(stepNumber({ value: '', direction: 'down' })).toBe(-1);
  });

  it('AC-7.NIU1 When the value is not a number, Then it steps as if it were empty', () => {
    expect(stepNumber({ value: 'abc', direction: 'up' })).toBe(1);
    expect(stepNumber({ value: undefined, direction: 'up' })).toBe(1);
    expect(stepNumber({ value: 'Infinity', direction: 'up' })).toBe(1);
  });

  it('AC-7.NIU1 When the value is off the step grid, Then it snaps to the grid in the step direction from min', () => {
    expect(stepNumber({ value: '4', direction: 'up', step: 2, min: 1 })).toBe(5);
    expect(stepNumber({ value: '4.5', direction: 'down', step: 1 })).toBe(4);
    expect(stepNumber({ value: '4.5', direction: 'up', step: 1 })).toBe(5);
    expect(stepNumber({ value: '5', direction: 'down', step: 2, min: 0 })).toBe(4);
  });

  it('AC-7.NIU1 When the result would pass a limit, Then it is clamped to min and max', () => {
    expect(stepNumber({ value: '10', direction: 'up', max: 10 })).toBe(10);
    expect(stepNumber({ value: '3', direction: 'down', min: 3 })).toBe(3);
    expect(stepNumber({ value: '20', direction: 'down', max: 10 })).toBe(10);
    expect(stepNumber({ value: '-4', direction: 'up', min: 0 })).toBe(0);
  });

  it('AC-7.NIU1 When step is any, Then it steps by 1 without snapping', () => {
    expect(stepNumber({ value: '1', direction: 'up', step: 'any' })).toBe(2);
    expect(stepNumber({ value: '4.5', direction: 'up', step: 'any' })).toBe(5.5);
    expect(stepNumber({ value: '4.5', direction: 'down', step: 'ANY' })).toBe(3.5);
  });

  it('AC-7.NIU1 When step is not a positive finite number, Then it behaves as 1', () => {
    expect(stepNumber({ value: '3', direction: 'up', step: 0 })).toBe(4);
    expect(stepNumber({ value: '3', direction: 'up', step: -2 })).toBe(4);
    expect(stepNumber({ value: '3', direction: 'up', step: 'x' })).toBe(4);
    expect(stepNumber({ value: '3', direction: 'up', step: undefined })).toBe(4);
  });

  it('AC-7.NIU1 When min, max and step arrive as numeric strings, Then they are read as numbers', () => {
    expect(stepNumber({ value: '4', direction: 'up', step: '2', min: '1' })).toBe(5);
    expect(stepNumber({ value: '9', direction: 'up', step: '2', max: '10' })).toBe(10);
  });

  it('AC-7.NIU1 When the step is fractional, Then the result has no float drift', () => {
    expect(stepNumber({ value: '0.1', direction: 'up', step: 0.2 })).toBe(0.2);
    expect(stepNumber({ value: '0.2', direction: 'up', step: 0.2 })).toBe(0.4);
    expect(stepNumber({ value: '0.3', direction: 'up', step: 0.1 })).toBe(0.4);
    expect(stepNumber({ value: '0.7', direction: 'down', step: 0.1 })).toBe(0.6);
    expect(stepNumber({ value: '1.1', direction: 'up', step: 0.1 })).toBe(1.2);
  });

  it('AC-7.NIU1 When max is not on the grid, Then the result never exceeds max', () => {
    expect(stepNumber({ value: '8', direction: 'up', step: 5, max: 9 })).toBe(9);
  });
});
