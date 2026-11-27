import { describe, expect, it } from 'vitest';
import { typeaheadIndex } from '../../src/components/overlays/internal/typeahead';

const LABELS = ['Rename', 'Duplicate', 'Pinned', 'Delete'];

describe('Given the pure typeaheadIndex (spec phase5-step7, MN-D6)', () => {
  it("AC-7.MNU1 When 'd' is typed from the first item, Then the next label that starts with it is returned", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 0, buffer: 'd' })).toBe(1);
  });

  it("AC-7.MNU1 When 'de' is typed, Then the label that starts with the whole buffer is returned", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 0, buffer: 'de' })).toBe(3);
  });

  it("AC-7.MNU1 When 'd' is typed from the second item, Then the next match is returned (cycling)", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 1, buffer: 'd' })).toBe(3);
  });

  it("AC-7.MNU1 When 'D' is typed, Then the match is case-insensitive", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 0, buffer: 'D' })).toBe(1);
  });

  it("AC-7.MNU1 When 'x' is typed, Then nothing matches and null is returned", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 0, buffer: 'x' })).toBeNull();
  });

  it("AC-7.MNU1 When 'p' is typed from the only matching item, Then that item is returned", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 2, buffer: 'p' })).toBe(2);
  });

  it('AC-7.MNU1 When the matches are past the last item, Then the search wraps to the start', () => {
    expect(typeaheadIndex({ labels: LABELS, current: 3, buffer: 'd' })).toBe(1);
    expect(typeaheadIndex({ labels: LABELS, current: 3, buffer: 'r' })).toBe(0);
  });

  it("AC-7.MNU1 When the same character is typed again, Then it cycles through the matches as a single 'd'", () => {
    expect(typeaheadIndex({ labels: LABELS, current: 1, buffer: 'dd' })).toBe(3);
    expect(typeaheadIndex({ labels: LABELS, current: 3, buffer: 'ddd' })).toBe(1);
  });

  it('AC-7.MNU1 When the buffer keeps matching the focused item, Then focus stays on it', () => {
    expect(typeaheadIndex({ labels: LABELS, current: 1, buffer: 'du' })).toBe(1);
  });

  it('AC-7.MNU1 When a label is padded or the case differs, Then it is trimmed and compared case-insensitively', () => {
    expect(typeaheadIndex({ labels: ['  Alpha ', 'beta'], current: 1, buffer: 'a' })).toBe(0);
    expect(typeaheadIndex({ labels: ['  Alpha ', 'beta'], current: 0, buffer: 'B' })).toBe(1);
  });

  it('AC-7.MNU1 When the buffer is empty, the list is empty or current is -1, Then it is handled', () => {
    expect(typeaheadIndex({ labels: LABELS, current: 0, buffer: '' })).toBeNull();
    expect(typeaheadIndex({ labels: [], current: -1, buffer: 'a' })).toBeNull();
    expect(typeaheadIndex({ labels: LABELS, current: -1, buffer: 'r' })).toBe(0);
  });

  it('AC-7.MNU1 When a label is disabled, Then it still matches (no skip is applied, MN-D9)', () => {
    expect(
      typeaheadIndex({ labels: ['Open', 'Delete (disabled)'], current: 0, buffer: 'de' }),
    ).toBe(1);
  });
});
