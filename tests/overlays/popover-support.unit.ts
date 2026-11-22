import { describe, expect, it } from 'vitest';
import { getPopoverSupport } from '../../src/components/overlays/internal/popover-support';

interface FakeOptions {
  showPopover?: boolean;
  hint?: boolean;
  anchor?: boolean;
}

/** A minimal document with just the surface the detection reads. */
function fakeDocument({ showPopover = true, hint = true, anchor = true }: FakeOptions = {}) {
  const prototype: Record<string, unknown> = {};
  if (showPopover) prototype['showPopover'] = () => undefined;
  const view = {
    HTMLElement: { prototype },
    CSS: {
      supports: (condition: string) =>
        anchor && (condition.includes('anchor-name') || condition.includes('position-area')),
    },
  };
  let created = 0;
  const doc = {
    defaultView: view,
    createElement: () => {
      created += 1;
      let value = 'manual';
      return {
        get popover() {
          return value;
        },
        set popover(next: string) {
          value = next === 'hint' && !hint ? 'manual' : next;
        },
      };
    },
    get created() {
      return created;
    },
  };
  return doc as unknown as Document & { created: number };
}

describe('Given getPopoverSupport', () => {
  it('C2 When every feature exists, Then all three are reported', () => {
    expect(getPopoverSupport(fakeDocument())).toEqual({ popover: true, hint: true, anchor: true });
  });

  it('C2 When showPopover is missing, Then the Popover API is reported missing', () => {
    expect(getPopoverSupport(fakeDocument({ showPopover: false })).popover).toBe(false);
  });

  it('C2 When popover="hint" does not read back, Then hint is reported missing', () => {
    expect(getPopoverSupport(fakeDocument({ hint: false })).hint).toBe(false);
  });

  it('C2 When anchor positioning is not supported, Then anchor is reported missing', () => {
    expect(getPopoverSupport(fakeDocument({ anchor: false })).anchor).toBe(false);
  });

  it('C2 When asked twice for the same document, Then it is computed once and cached', () => {
    const doc = fakeDocument();
    const first = getPopoverSupport(doc);
    expect(getPopoverSupport(doc)).toBe(first);
    expect(doc.created).toBe(1);
  });
});
