import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';

// One document per file: the warn-once registry is per document, so the count below is exact
// only for the first render in this file.
const FIXTURE = `
<au-tabs aria-label="Package manager">
  <au-tab slot="tab" value="npm">npm</au-tab>
  <au-tab slot="tab" value="pnpm">pnpm</au-tab>
  <au-tab slot="tab" value="yarn">yarn</au-tab>
  <au-tab slot="tab" value="bun">bun</au-tab>
  <au-tab slot="tab" value="">blank</au-tab>
  <au-tab slot="tab" value="npm">npm again</au-tab>
  <au-tab-panel slot="tab" value="stray">stray panel</au-tab-panel>
  <au-tab value="loose">loose tab</au-tab>
  <au-tab-panel value="npm">npm</au-tab-panel>
  <au-tab-panel value="pnpm">pnpm</au-tab-panel>
  <au-tab-panel value="yarn">yarn</au-tab-panel>
  <au-tab-panel value="deno">deno</au-tab-panel>
</au-tabs>`;

describe('Given au-tabs with misplaced, blank, duplicate and unpaired items', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-5.TB13 When rendered twice in one document, Then each warning key logs exactly once and names the tag and the value', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);

    const first = await render(FIXTURE);
    await render(FIXTURE, { clearStage: false });
    await first.waitForChanges();
    await new Promise<void>((resolve) => setTimeout(resolve, 80));

    const messages = warn.mock.calls.map((call) => String(call[0]));
    expect(messages).toHaveLength(5);
    const expected = [
      /au-tab-panel value="stray"/, // wrong-slot (the tab slot is checked first)
      /au-tab value=""/, // blank-value
      /au-tab value="npm"/, // duplicate-value
      /au-tab value="bun"/, // missing-panel
      /au-tab-panel value="deno"/, // orphan-panel
    ];
    for (const pattern of expected) {
      expect(messages.filter((message) => pattern.test(message))).toHaveLength(1);
    }
  });
});
