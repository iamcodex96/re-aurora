import { describe, expect, it } from 'vitest';
import { revealScrollTop } from '../../src/components/navigation/internal/reveal';

const base = { scrollTop: 100, containerHeight: 300, margin: 0 };

describe('Given revealScrollTop', () => {
  it('AC-5.SNU1 When the item is fully visible, Then scrollTop is unchanged', () => {
    expect(revealScrollTop({ ...base, itemTop: 50, itemHeight: 20 })).toBe(100);
  });

  it('AC-5.SNU1 When the item is below the container, Then the bottom edge is aligned', () => {
    expect(revealScrollTop({ ...base, itemTop: 290, itemHeight: 20 })).toBe(110);
  });

  it('AC-5.SNU1 When the item is above the container, Then the top edge is aligned', () => {
    expect(revealScrollTop({ ...base, itemTop: -30, itemHeight: 20 })).toBe(70);
  });

  it('AC-5.SNU1 When the item is taller than the container, Then its top is aligned', () => {
    expect(revealScrollTop({ ...base, itemTop: 400, itemHeight: 500 })).toBe(500);
  });

  it('AC-5.SNU1 When a margin is kept, Then the nearest edge keeps that much space', () => {
    expect(revealScrollTop({ ...base, margin: 8, itemTop: 290, itemHeight: 20 })).toBe(118);
    expect(revealScrollTop({ ...base, margin: 8, itemTop: -30, itemHeight: 20 })).toBe(62);
  });

  it('AC-5.SNU1 When the result would be negative, Then it is clamped to 0', () => {
    expect(
      revealScrollTop({
        scrollTop: 10,
        containerHeight: 300,
        margin: 0,
        itemTop: -50,
        itemHeight: 20,
      }),
    ).toBe(0);
  });
});
