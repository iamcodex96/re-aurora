import { describe, expect, it } from 'vitest';
import { ToastQueue } from '../../src/components/feedback/internal/toast-queue';

const fill = (queue: ToastQueue<string>, count: number): void => {
  for (let index = 1; index <= count; index += 1) queue.enqueue(String(index), `content ${index}`);
};

describe('Given a ToastQueue', () => {
  it('AC-4.Q5 When five ids are enqueued with maxVisible 3, Then visible is 1 to 3 and queued is 4 and 5', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    expect(queue.visible).toEqual(['1', '2', '3']);
    expect(queue.queued).toEqual(['4', '5']);
  });

  it('AC-4.Q5 When visible id 2 is removed, Then 4 is promoted and visible is 1, 3, 4', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    const result = queue.remove('2');

    expect(result.removed).toBe(true);
    expect(result.promoted).toEqual(['4']);
    expect(queue.visible).toEqual(['1', '3', '4']);
    expect(queue.queued).toEqual(['5']);
  });

  it('AC-4.Q5 When queued id 5 is removed, Then nothing is promoted', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    const result = queue.remove('5');

    expect(result.removed).toBe(true);
    expect(result.promoted).toEqual([]);
    expect(queue.visible).toEqual(['1', '2', '3']);
    expect(queue.queued).toEqual(['4']);
  });

  it('AC-4.Q5 When an unknown id is removed, Then the state is unchanged', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    const result = queue.remove('nope');

    expect(result.removed).toBe(false);
    expect(result.promoted).toEqual([]);
    expect(queue.visible).toEqual(['1', '2', '3']);
    expect(queue.queued).toEqual(['4', '5']);
  });

  it('AC-4.Q6 When a visible id is enqueued again, Then it is updated in place with the new content', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 4);

    expect(queue.enqueue('2', 'new')).toBe('updated-visible');

    expect(queue.visible).toEqual(['1', '2', '3']);
    expect(queue.queued).toEqual(['4']);
    expect(queue.get('2')).toBe('new');
  });

  it('AC-4.Q6 When a queued id is enqueued again, Then it keeps its queue position', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    expect(queue.enqueue('4', 'new')).toBe('updated-queued');

    expect(queue.queued).toEqual(['4', '5']);
    expect(queue.get('4')).toBe('new');
  });

  it('AC-4.Q6 When an id that left is enqueued again, Then it is a new toast at the end', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 4);
    queue.remove('1');

    expect(queue.visible).toEqual(['2', '3', '4']);
    expect(queue.enqueue('1', 'again')).toBe('queued');

    expect(queue.queued).toEqual(['1']);
    expect(queue.visible).toEqual(['2', '3', '4']);
  });

  it('AC-4.Q6 When the queue has room, Then a new id is visible', () => {
    const queue = new ToastQueue<string>(3);
    expect(queue.enqueue('a', 'x')).toBe('visible');
    expect(queue.has('a')).toBe(true);
    expect(queue.has('b')).toBe(false);
  });

  it('AC-4.Q7 When maxVisible is raised to 5, Then both queued ids are reported promoted', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    const result = queue.setMaxVisible(5);

    expect(result.promoted).toEqual(['4', '5']);
    expect(queue.visible).toEqual(['1', '2', '3', '4', '5']);
    expect(queue.queued).toEqual([]);
  });

  it('AC-4.Q7 When maxVisible is lowered to 1, Then no visible id is removed and promotion waits until fewer than 1 are visible', () => {
    const queue = new ToastQueue<string>(3);
    fill(queue, 5);

    const lowered = queue.setMaxVisible(1);
    expect(lowered.promoted).toEqual([]);
    expect(queue.visible).toEqual(['1', '2', '3']);

    expect(queue.remove('1').promoted).toEqual([]);
    expect(queue.remove('2').promoted).toEqual([]);
    expect(queue.visible).toEqual(['3']);
    expect(queue.remove('3').promoted).toEqual(['4']);
    expect(queue.visible).toEqual(['4']);
    expect(queue.queued).toEqual(['5']);
  });

  it('AC-4.Q7 When maxVisible is 0, -2, 1.5 or NaN, Then the queue uses 3', () => {
    for (const value of [0, -2, 1.5, Number.NaN, '2', undefined]) {
      const queue = new ToastQueue<string>(value);
      expect(queue.maxVisible, String(value)).toBe(3);
      fill(queue, 5);
      expect(queue.visible).toHaveLength(3);

      const other = new ToastQueue<string>(2);
      other.setMaxVisible(value);
      expect(other.maxVisible, String(value)).toBe(3);
    }
  });
});
