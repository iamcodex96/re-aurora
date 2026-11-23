import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so the counts below are exact
// only for the first renders in this file.
describe('Given au-nav-group without a label', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-5.SN5 When groups render, Then a labelled group logs nothing and unlabelled ones log one warning naming the tag and label', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const labelled = await render(
      '<div><au-nav-group><span slot="label">Guide</span><au-nav-link href="#a">A</au-nav-link></au-nav-group></div>',
    );
    await labelled.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 30));
    expect(warn).not.toHaveBeenCalled();

    const unlabelled = await render(
      `<div>
        <au-nav-group><au-nav-link href="#b">B</au-nav-link></au-nav-group>
        <au-nav-group non-collapsible><au-nav-link href="#c">C</au-nav-link></au-nav-group>
      </div>`,
      { clearStage: false },
    );
    await unlabelled.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 30));

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatch(/au-nav-group/);
    expect(messages[0]).toMatch(/label/);
  });
});
