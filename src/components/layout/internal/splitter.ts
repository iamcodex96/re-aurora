/**
 * Pure keyboard mapping of `au-splitter` (spec phase5-step7, SP-D4). It has no DOM dependency. The
 * orientation names the layout of the panes, as the component's `orientation` does.
 */
export type SplitterAxis = 'horizontal' | 'vertical';

export interface SplitterKeyInput {
  /** `KeyboardEvent.key`. */
  key: string;
  value: number;
  min: number;
  max: number;
  step: number;
  orientation: SplitterAxis;
  /** Swaps the horizontal arrows only. */
  rtl: boolean;
}

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * The value after `key`, clamped to `[min, max]`, or `null` when the key is not a splitter key for
 * this orientation. The result may equal `value`: the caller decides whether anything changed.
 * Enter (collapse) is the caller's, because it needs the value before the collapse.
 */
export function splitterKeyValue(input: SplitterKeyInput): number | null {
  const { key, value, min, max, step, orientation, rtl } = input;
  if (key === 'Home') return min;
  if (key === 'End') return max;
  let direction = 0;
  if (orientation === 'horizontal') {
    if (key === 'ArrowRight') direction = rtl ? -1 : 1;
    else if (key === 'ArrowLeft') direction = rtl ? 1 : -1;
  } else if (key === 'ArrowDown') direction = 1;
  else if (key === 'ArrowUp') direction = -1;
  if (direction === 0) return null;
  return clamp(value + direction * step, min, max);
}
