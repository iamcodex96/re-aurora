import { describe, expect, it } from 'vitest';
import {
  initialTabStop,
  rovingTargetIndex,
  type RovingKeyInput,
} from '../../../src/shared/roving-focus';

const COUNT = 4;

function skip(...indexes: number[]): (index: number) => boolean {
  return (index) => indexes.includes(index);
}

function target(overrides: Partial<RovingKeyInput> & { key: string }): number | null {
  return rovingTargetIndex({
    current: 1,
    count: COUNT,
    orientation: 'vertical',
    rtl: false,
    loop: true,
    homeEnd: false,
    isSkipped: skip(),
    ...overrides,
  });
}

describe('Given rovingTargetIndex with vertical orientation', () => {
  it('AC-2.F1 When ArrowDown or ArrowUp is pressed on index 1, Then it returns 2 and 0', () => {
    expect(target({ key: 'ArrowDown' })).toBe(2);
    expect(target({ key: 'ArrowUp' })).toBe(0);
  });

  it('AC-2.F2 When ArrowLeft, ArrowRight, Home, Tab or a is pressed, Then it returns null', () => {
    for (const key of ['ArrowLeft', 'ArrowRight', 'Home', 'Tab', 'a']) {
      expect(target({ key }), key).toBeNull();
    }
  });
});

describe('Given rovingTargetIndex with horizontal orientation', () => {
  it('AC-2.F3 When ArrowRight or ArrowLeft is pressed on index 1, Then it moves next and previous', () => {
    expect(target({ orientation: 'horizontal', key: 'ArrowRight' })).toBe(2);
    expect(target({ orientation: 'horizontal', key: 'ArrowLeft' })).toBe(0);
  });

  it('AC-2.F3 When rtl is true, Then ArrowRight and ArrowLeft are mirrored', () => {
    expect(target({ orientation: 'horizontal', rtl: true, key: 'ArrowRight' })).toBe(0);
    expect(target({ orientation: 'horizontal', rtl: true, key: 'ArrowLeft' })).toBe(2);
  });

  it('AC-2.F3 When ArrowUp or ArrowDown is pressed, Then it returns null', () => {
    expect(target({ orientation: 'horizontal', key: 'ArrowUp' })).toBeNull();
    expect(target({ orientation: 'horizontal', key: 'ArrowDown' })).toBeNull();
  });
});

describe('Given rovingTargetIndex with both orientation', () => {
  it('AC-2.F4 When any arrow is pressed on index 1, Then Down and Right return 2 and Up and Left return 0', () => {
    expect(target({ orientation: 'both', key: 'ArrowDown' })).toBe(2);
    expect(target({ orientation: 'both', key: 'ArrowRight' })).toBe(2);
    expect(target({ orientation: 'both', key: 'ArrowUp' })).toBe(0);
    expect(target({ orientation: 'both', key: 'ArrowLeft' })).toBe(0);
  });

  it('AC-2.F4 When rtl is true, Then Left returns 2 and Right returns 0 while Up and Down are unchanged', () => {
    expect(target({ orientation: 'both', rtl: true, key: 'ArrowLeft' })).toBe(2);
    expect(target({ orientation: 'both', rtl: true, key: 'ArrowRight' })).toBe(0);
    expect(target({ orientation: 'both', rtl: true, key: 'ArrowDown' })).toBe(2);
    expect(target({ orientation: 'both', rtl: true, key: 'ArrowUp' })).toBe(0);
  });
});

describe('Given rovingTargetIndex at the ends of the list', () => {
  it('AC-2.F5 When loop is true, Then next from the last wraps to 0 and previous from 0 wraps to 3', () => {
    expect(target({ current: 3, key: 'ArrowDown', loop: true })).toBe(0);
    expect(target({ current: 0, key: 'ArrowUp', loop: true })).toBe(3);
  });

  it('AC-2.F6 When loop is false, Then next from the last stays 3 and previous from 0 stays 0', () => {
    expect(target({ current: 3, key: 'ArrowDown', loop: false })).toBe(3);
    expect(target({ current: 0, key: 'ArrowUp', loop: false })).toBe(0);
  });
});

describe('Given rovingTargetIndex with skipped items', () => {
  it('AC-2.F7 When index 2 is skipped, Then next from 1 returns 3', () => {
    expect(target({ key: 'ArrowDown', isSkipped: skip(2) })).toBe(3);
  });

  it('AC-2.F7 When indexes 2 and 3 are skipped and loop is true, Then next from 1 returns 0', () => {
    expect(target({ key: 'ArrowDown', isSkipped: skip(2, 3), loop: true })).toBe(0);
  });

  it('AC-2.F7 When only index 1 is eligible, Then any arrow from 1 returns 1', () => {
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight']) {
      expect(target({ key, orientation: 'both', isSkipped: skip(0, 2, 3) }), key).toBe(1);
    }
  });

  it('AC-2.F7 When loop is false and nothing eligible lies ahead, Then it returns the current index', () => {
    expect(target({ current: 2, key: 'ArrowDown', loop: false, isSkipped: skip(3) })).toBe(2);
  });

  it('AC-2.F8 When every index is skipped, Then every handled key returns null', () => {
    const all = skip(0, 1, 2, 3);
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Home', 'End']) {
      expect(target({ key, orientation: 'both', homeEnd: true, isSkipped: all }), key).toBeNull();
    }
  });

  it('AC-2.F8 When count is 0, Then it returns null', () => {
    expect(target({ key: 'ArrowDown', count: 0, current: -1 })).toBeNull();
  });
});

describe('Given rovingTargetIndex with Home and End', () => {
  it('AC-2.F9 When homeEnd is true and indexes 0 and 3 are skipped, Then Home returns 1 and End returns 2', () => {
    expect(target({ key: 'Home', homeEnd: true, isSkipped: skip(0, 3) })).toBe(1);
    expect(target({ key: 'End', homeEnd: true, isSkipped: skip(0, 3) })).toBe(2);
  });

  it('AC-2.F9 When homeEnd is false, Then Home and End return null', () => {
    expect(target({ key: 'Home', homeEnd: false })).toBeNull();
    expect(target({ key: 'End', homeEnd: false })).toBeNull();
  });
});

describe('Given rovingTargetIndex with no current item', () => {
  it('AC-2.F10 When current is -1, Then next is the first eligible index and previous the last eligible index', () => {
    expect(target({ current: -1, key: 'ArrowDown', isSkipped: skip(0) })).toBe(1);
    expect(target({ current: -1, key: 'ArrowUp', isSkipped: skip(3) })).toBe(2);
  });

  it('AC-2.F10 When current is -1 and loop is false, Then next and previous still pick the first and last eligible index', () => {
    expect(target({ current: -1, key: 'ArrowDown', loop: false, isSkipped: skip(0) })).toBe(1);
    expect(target({ current: -1, key: 'ArrowUp', loop: false, isSkipped: skip(3) })).toBe(2);
  });
});

describe('Given initialTabStop', () => {
  const stop = (
    input: Partial<{ count: number; selected: number; isSkipped: (index: number) => boolean }>,
  ): number => initialTabStop({ count: COUNT, selected: -1, isSkipped: skip(), ...input });

  it('AC-2.F11 When selected is 2 and not skipped, Then it returns 2', () => {
    expect(stop({ selected: 2 })).toBe(2);
  });

  it('AC-2.F11 When selected is 2 and skipped, Then it returns the first non-skipped index', () => {
    expect(stop({ selected: 2, isSkipped: skip(2) })).toBe(0);
    expect(stop({ selected: 2, isSkipped: skip(0, 2) })).toBe(1);
  });

  it('AC-2.F11 When nothing is selected and index 0 is skipped, Then it returns 1', () => {
    expect(stop({ selected: -1, isSkipped: skip(0) })).toBe(1);
  });

  it('AC-2.F11 When every index is skipped or count is 0, Then it returns -1', () => {
    expect(stop({ isSkipped: skip(0, 1, 2, 3) })).toBe(-1);
    expect(stop({ count: 0 })).toBe(-1);
  });
});
