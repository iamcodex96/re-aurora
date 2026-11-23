import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so the counts below are exact
// only for the first renders in this file.
describe('Given au-nav-link with invalid aria-current and blank href values', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-5.NBL3 When hosts render, Then one warning per key names the tag and the value, and aria-current="false" logs nothing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const first = await render(
      `<div>
        <au-nav-link href="/a" aria-current="bogus">A</au-nav-link>
        <au-nav-link href="/b" aria-current="bogus">B</au-nav-link>
        <au-nav-link href="/c" aria-current="false">C</au-nav-link>
        <au-nav-link href="/d" aria-current="false">D</au-nav-link>
      </div>`,
    );
    await first.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 30));

    const afterCurrent = warn.mock.calls.map((call) => String(call[0]));
    expect(afterCurrent).toHaveLength(1);
    expect(afterCurrent[0]).toMatch(/au-nav-link/);
    expect(afterCurrent[0]).toMatch(/aria-current/);
    expect(afterCurrent[0]).toMatch(/bogus/);

    const second = await render(
      `<div>
        <au-nav-link href="">Empty</au-nav-link>
        <au-nav-link href="  ">Blank</au-nav-link>
      </div>`,
      { clearStage: false },
    );
    await second.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 30));

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages).toHaveLength(2);
    expect(messages[1]).toMatch(/au-nav-link/);
    expect(messages[1]).toMatch(/href/);
  });
});
