import { describe, expect, it, render, vi } from '@stencil/vitest';

// Warnings are counted once per document, and the document is shared by the file, so the first
// render of this file is the warning assertion.
describe('Given au-button ARIA token warnings', () => {
  it('AC-5.A5 When invalid tokens render, Then each attribute warns once per document and valid or omitted values never warn', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    await render(
      '<div><au-button aria-pressed="on">A</au-button><au-button aria-pressed="on">B</au-button><au-button aria-pressed="on">C</au-button></div>',
    );
    expect(warn).toHaveBeenCalledTimes(1);
    const first = String(warn.mock.calls[0]?.[0]);
    expect(first).toContain('au-button');
    expect(first).toContain('aria-pressed');
    expect(first).toMatch(/aria-pressed[\s\S]*\bon\b/);

    await render('<div><au-button aria-current="bogus">D</au-button></div>');
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[1]?.[0])).toContain('aria-current');

    await render(
      '<div><au-button aria-pressed="false">E</au-button><au-button aria-haspopup="false">F</au-button><au-button aria-current="false">G</au-button><au-button aria-current="">H</au-button></div>',
    );
    expect(warn).toHaveBeenCalledTimes(2);

    warn.mockRestore();
  });
});
