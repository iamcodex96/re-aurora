import { describe, expect, it } from 'vitest';
import { indicatorGeometry } from '../../src/components/navigation/au-tabs/internal/indicator-geometry';

const CONTAINER = { left: 100, top: 50, width: 400, height: 40 };
const TAB = { left: 180, top: 50, width: 60, height: 40 };
const NO_SCROLL = { left: 0, top: 0 };

describe('Given indicatorGeometry', () => {
  it('AC-5.TBU2 When called in LTR with no scroll, Then it returns the tab rect relative to the container', () => {
    expect(
      indicatorGeometry({ container: CONTAINER, scroll: NO_SCROLL, rtl: false, tab: TAB }),
    ).toEqual({ inlineStart: 80, blockStart: 0, inlineSize: 60, blockSize: 40 });
  });

  it('AC-5.TBU3 When called in RTL, Then inlineStart is measured from the right edge and the other values are unchanged', () => {
    // Container right 500 minus tab right 240.
    expect(
      indicatorGeometry({ container: CONTAINER, scroll: NO_SCROLL, rtl: true, tab: TAB }),
    ).toEqual({ inlineStart: 260, blockStart: 0, inlineSize: 60, blockSize: 40 });
  });

  it('AC-5.TBU4 When the container is scrolled in LTR (scrollLeft 30), Then inlineStart includes the scroll offset', () => {
    expect(
      indicatorGeometry({
        container: CONTAINER,
        scroll: { left: 30, top: 0 },
        rtl: false,
        tab: TAB,
      }).inlineStart,
    ).toBe(110);
  });

  it("AC-5.TBU4 When the container is scrolled in RTL with Chromium's negative scrollLeft (-30), Then inlineStart is 290", () => {
    expect(
      indicatorGeometry({
        container: CONTAINER,
        scroll: { left: -30, top: 0 },
        rtl: true,
        tab: TAB,
      }).inlineStart,
    ).toBe(290);
  });

  it('AC-5.TBU4 When a vertical container is scrolled (scrollTop 20) and the tab top is 90, Then blockStart is 60', () => {
    expect(
      indicatorGeometry({
        container: CONTAINER,
        scroll: { left: 0, top: 20 },
        rtl: false,
        tab: { left: 100, top: 90, width: 80, height: 30 },
      }),
    ).toEqual({ inlineStart: 0, blockStart: 60, inlineSize: 80, blockSize: 30 });
  });
});
