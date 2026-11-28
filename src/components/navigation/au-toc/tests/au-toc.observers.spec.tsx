import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  installIntersectionObserverStub,
  type IntersectionObserverStub,
} from '../../../../../tests/helpers/intersection-observer-stub';

type TocHost = HTMLElement & { refresh(): Promise<void> };

const FT = `<div id="doc"><h2 id="a">Alpha</h2><h3 id="a1">Alpha one</h3><h2 id="b">Beta</h2></div>
<au-toc id="toc" for="doc"></au-toc>`;

let stub: IntersectionObserverStub;

beforeEach(() => {
  stub = installIntersectionObserverStub();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
});

describe('Given au-toc on the observers module', () => {
  it('AC-8.OB14 When it is rendered, Then exactly one observer was built, observing the headings in order', async () => {
    const result = await render(`<div id="stage">${FT}</div>`);
    await result.waitForChanges();
    expect(stub.instances).toHaveLength(1);
    expect(stub.instances[0]?.observed.map((element) => element.id)).toEqual(['a', 'a1', 'b']);
  });

  it('AC-8.OB14 When it is discovered again, Then the previous observation is cleaned up and a new observer observes the new list', async () => {
    const result = await render(`<div id="stage">${FT}</div>`);
    await result.waitForChanges();
    const stage = result.root as HTMLElement;
    const toc = stage.querySelector('au-toc') as TocHost;

    const added = stage.ownerDocument.createElement('h2');
    added.id = 'c';
    added.textContent = 'Gamma';
    (stage.querySelector('#doc') as HTMLElement).append(added);
    await toc.refresh();
    await result.waitForChanges();

    expect(stub.instances.length).toBeGreaterThanOrEqual(2);
    const latest = stub.instances[stub.instances.length - 1];
    const previous = stub.instances.slice(0, -1);
    expect(latest?.observed.map((element) => element.id)).toEqual(['a', 'a1', 'b', 'c']);
    expect(latest?.disconnectCalls).toBe(0);
    for (const observer of previous) expect(observer.disconnectCalls).toBe(1);
  });
});
