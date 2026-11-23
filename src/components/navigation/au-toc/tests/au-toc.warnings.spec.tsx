import { afterEach, describe, expect, it, render, vi } from '@stencil/vitest';
import { installIntersectionObserverStub } from '../../../../../tests/helpers/intersection-observer-stub';

// One document per file: the warn-once registry is per document, so the count below is exact
// only for the first render in this file.
describe('Given au-toc with every kind of problem', () => {
  afterEach(() => vi.restoreAllMocks());

  it('AC-5.TC8 When rendered, Then each of the five keys warns exactly once and names au-toc', async () => {
    const stub = installIntersectionObserverStub();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const result = await render(`<div id="stage">
        <div id="d1"><h2>No id</h2></div>
        <div id="d2"><h2>No id either</h2></div>
        <au-toc id="t1" for="d1"></au-toc>
        <au-toc id="t2" for="d2"></au-toc>
        <au-toc id="t3" for="d1" selector="h2["></au-toc>
        <au-toc id="t4" for="nope"></au-toc>
        <au-toc id="t5" for="d1" root-margin="bogus"></au-toc>
        <div id="shadow-host"></div>
      </div>`);
      const host = (result.root as HTMLElement).querySelector('#shadow-host') as HTMLElement;
      const shadow = host.attachShadow({ mode: 'open' });
      shadow.innerHTML =
        '<div id="sdoc"><h2 id="s1">Shadowed</h2></div><au-toc for="sdoc"></au-toc>';
      await result.waitForChanges();
      await new Promise<void>((resolve) => setTimeout(resolve, 100));
      await result.waitForChanges();

      const messages = warn.mock.calls.map((call) => String(call[0]));
      expect(messages).toHaveLength(5);
      for (const message of messages) expect(message).toMatch(/^au-toc: /);
      const expected = [
        /no id/, // missing-id
        /selector "h2\[" is not a valid/, // invalid-selector
        /for="nope" matches no element/, // missing-container
        /shadow root/, // shadow-container
        /root-margin "bogus"/, // root-margin
      ];
      for (const pattern of expected) {
        expect(messages.filter((message) => pattern.test(message))).toHaveLength(1);
      }
      // The invalid margin does not leave the observer unconstructed: the default is used.
      expect(stub.attempts.some((options) => options?.rootMargin === '0px 0px -50% 0px')).toBe(
        true,
      );
    } finally {
      stub.restore();
    }
  });
});
