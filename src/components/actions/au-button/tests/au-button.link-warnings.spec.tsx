import { describe, expect, it, render, vi } from '@stencil/vitest';

// Warnings are counted once per document, and the document is shared by the file, so the first
// render of this file is the warning assertion.
describe('Given au-button link mode warnings', () => {
  it('AC-5.L10 When link-mode conflicts render, Then each warns once per document and a plain link never warns', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await render(
      '<div><au-button href="/x" type="submit">A</au-button><au-button href="/x" type="submit">B</au-button></div>',
    );
    expect(warn).toHaveBeenCalledTimes(1);
    const typeWarning = String(warn.mock.calls[0]?.[0]);
    expect(typeWarning).toContain('au-button');
    expect(typeWarning).toContain('href');
    expect(typeWarning).toContain('type');

    await render('<div><au-button href="/x" aria-pressed="true">C</au-button></div>');
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[1]?.[0])).toContain('aria-pressed');

    await render(
      '<div><au-button href="/x" popovertarget="p">D</au-button><div id="p" popover></div></div>',
    );
    expect(warn).toHaveBeenCalledTimes(3);
    expect(String(warn.mock.calls[2]?.[0])).toContain('popovertarget');

    await render('<div><au-button href="/x">E</au-button></div>');
    expect(warn).toHaveBeenCalledTimes(3);

    warn.mockRestore();
  });
});
