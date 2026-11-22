export type RovingOrientation = 'horizontal' | 'vertical' | 'both';

export interface RovingKeyInput {
  /** `KeyboardEvent.key`. */
  key: string;
  /** Index of the focused item, -1 when none. */
  current: number;
  count: number;
  orientation: RovingOrientation;
  rtl: boolean;
  loop: boolean;
  homeEnd: boolean;
  isSkipped: (index: number) => boolean;
}

type Move = 'next' | 'previous' | 'first' | 'last';

function resolveMove({
  key,
  orientation,
  rtl,
  homeEnd,
}: Pick<RovingKeyInput, 'key' | 'orientation' | 'rtl' | 'homeEnd'>): Move | null {
  const vertical = orientation !== 'horizontal';
  const horizontal = orientation !== 'vertical';

  if (vertical && key === 'ArrowDown') return 'next';
  if (vertical && key === 'ArrowUp') return 'previous';
  if (horizontal && key === 'ArrowRight') return rtl ? 'previous' : 'next';
  if (horizontal && key === 'ArrowLeft') return rtl ? 'next' : 'previous';
  if (homeEnd && key === 'Home') return 'first';
  if (homeEnd && key === 'End') return 'last';
  return null;
}

function firstEligible(count: number, isSkipped: (index: number) => boolean): number {
  for (let index = 0; index < count; index += 1) {
    if (!isSkipped(index)) return index;
  }
  return -1;
}

function lastEligible(count: number, isSkipped: (index: number) => boolean): number {
  for (let index = count - 1; index >= 0; index -= 1) {
    if (!isSkipped(index)) return index;
  }
  return -1;
}

/** Target index, or `null` when the key is not handled or no item is eligible. May equal `current`. */
export function rovingTargetIndex(input: RovingKeyInput): number | null {
  const { count, current, loop, isSkipped } = input;
  const move = resolveMove(input);
  if (move === null) return null;

  const first = firstEligible(count, isSkipped);
  if (first === -1) return null;

  if (move === 'first') return first;
  if (move === 'last') return lastEligible(count, isSkipped);

  const hasCurrent = current >= 0 && current < count;
  if (!hasCurrent) return move === 'next' ? first : lastEligible(count, isSkipped);

  const step = move === 'next' ? 1 : -1;
  for (let distance = 1; distance <= count; distance += 1) {
    const raw = current + step * distance;
    if (!loop && (raw < 0 || raw >= count)) return current;
    const index = (raw + count) % count;
    if (!isSkipped(index)) return index;
  }
  return current;
}

/** The selected index when it is not skipped, else the first non-skipped index, else -1. */
export function initialTabStop(input: {
  count: number;
  /** -1 when nothing is selected. */
  selected: number;
  isSkipped: (index: number) => boolean;
}): number {
  const { count, selected, isSkipped } = input;
  if (selected >= 0 && selected < count && !isSkipped(selected)) return selected;
  return firstEligible(count, isSkipped);
}
