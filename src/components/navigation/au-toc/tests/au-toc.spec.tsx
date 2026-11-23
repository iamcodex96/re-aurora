import { afterEach, beforeEach, describe, expect, it, render, vi } from '@stencil/vitest';
import {
  installIntersectionObserverStub,
  type IntersectionObserverStub,
} from '../../../../../tests/helpers/intersection-observer-stub';

type TocHost = HTMLElement & { refresh(): Promise<void> };

/** FT from the spec. */
const FT = `<div id="doc"><h2 id="a">Alpha</h2><h3 id="a1">Alpha one</h3><h2 id="b">Beta</h2></div>
<au-toc id="toc" for="doc"></au-toc>`;

let stub: IntersectionObserverStub;

beforeEach(() => {
  stub = installIntersectionObserverStub();
  // Missing ids and the like warn once per document; keep the output clean.
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});

afterEach(() => {
  stub.restore();
  vi.restoreAllMocks();
  Reflect.deleteProperty(window, 'innerHeight');
});

async function renderToc(markup = FT) {
  const result = await render(`<div id="stage">${markup}</div>`);
  await result.waitForChanges();
  const stage = result.root as HTMLElement;
  const toc = stage.querySelector('au-toc') as TocHost;
  /** Waits for a frame (a timer in happy-dom: it has no layout), then lets Stencil settle. */
  const settle = async (): Promise<void> => {
    await new Promise<void>((resolve) => setTimeout(resolve, 60));
    await result.waitForChanges();
  };
  await settle();
  const shadow = (): ShadowRoot => toc.shadowRoot as ShadowRoot;
  const links = (): HTMLAnchorElement[] =>
    Array.from(shadow().querySelectorAll('a')) as HTMLAnchorElement[];
  const hrefs = (): Array<string | null> => links().map((link) => link.getAttribute('href'));
  return { ...result, stage, toc, shadow, links, hrefs, settle };
}

const heading = (stage: HTMLElement, id: string): HTMLElement =>
  stage.querySelector(`#${id}`) as HTMLElement;

/** Stubs the layout: tops of the headings, and the viewport height the component reads. */
function stubGeometry(stage: HTMLElement, tops: Record<string, number>, viewportHeight = 1000) {
  Object.defineProperty(window, 'innerHeight', { configurable: true, value: viewportHeight });
  for (const [id, top] of Object.entries(tops)) {
    (heading(stage, id) as HTMLElement).getBoundingClientRect = () =>
      ({ top, bottom: top + 20, left: 0, right: 100, width: 100, height: 20 }) as DOMRect;
  }
}

describe('Given au-toc with the FT fixture', () => {
  it('AC-5.TC1 When rendered and loaded, Then a named nav holds the heading slot and a nested ol of links, and nothing is current', async () => {
    const { toc, shadow, links } = await renderToc();
    const nav = shadow().querySelector('nav[part="nav"]') as HTMLElement;
    expect(nav).toHaveAttribute('aria-label', 'On this page');
    expect(nav.querySelector('slot[name="heading"]')).not.toBeNull();

    const list = nav.querySelector(':scope > ol[part="list"]') as HTMLElement;
    const items = Array.from(list.querySelectorAll(':scope > li[part="item"]'));
    expect(items).toHaveLength(2);
    const first = items[0] as HTMLElement;
    const alpha = first.querySelector(':scope > a[part="link"]') as HTMLElement;
    expect(alpha).toHaveAttribute('href', '#a');
    expect(alpha.textContent).toBe('Alpha');
    const nested = first.querySelector(':scope > ol[part="list"]') as HTMLElement;
    const child = nested.querySelector('a') as HTMLElement;
    expect(child).toHaveAttribute('href', '#a1');
    expect(child.textContent).toBe('Alpha one');
    const beta = (items[1] as HTMLElement).querySelector('a') as HTMLElement;
    expect(beta).toHaveAttribute('href', '#b');
    expect(beta.textContent).toBe('Beta');

    expect(links().filter((link) => link.hasAttribute('aria-current'))).toHaveLength(0);
    expect(toc).not.toHaveAttribute('empty');
  });

  it('AC-5.TC2 When headings lack an id, are ignored, relabelled or have unusual ids, Then the links follow the discovery rules', async () => {
    const { hrefs, links } = await renderToc(`<div id="doc">
        <h2 id="a">Alpha</h2><h3 id="a1">Alpha one</h3><h2 id="b">Beta</h2>
        <h2>No id</h2>
        <h2 id="ign" data-toc-ignore>Ignored</h2>
        <h2 id="lab" data-toc-label="Short">A very long heading</h2>
        <h2 id="my id">Spaced</h2>
      </div>
      <au-toc id="toc" for="doc"><h2 slot="heading" id="title">On this page</h2></au-toc>`);
    expect(hrefs()).toEqual(['#a', '#a1', '#b', '#lab', '#my%20id']);
    const lab = links().find((link) => link.getAttribute('href') === '#lab') as HTMLElement;
    expect(lab.textContent).toBe('Short');
    expect(links().map((link) => link.textContent)).not.toContain('No id');
    expect(links().map((link) => link.textContent)).not.toContain('Ignored');
    expect(links().map((link) => link.textContent)).not.toContain('On this page');
  });

  it('AC-5.TC3 When for is not set, Then the first main is the container, else the whole document', async () => {
    const withMain = await renderToc(
      `<h2 id="out">Out</h2><main><h2 id="in">In</h2></main><au-toc id="toc"></au-toc>`,
    );
    expect(withMain.hrefs()).toEqual(['#in']);

    const withoutMain = await renderToc(
      `<h2 id="out">Out</h2><div><h2 id="in">In</h2></div><au-toc id="toc"></au-toc>`,
    );
    expect(withoutMain.hrefs()).toEqual(['#out', '#in']);
  });
});

describe('Given au-toc whose content changes', () => {
  it('AC-5.TC4 When the container has no heading and one is added then removed, Then empty and the nav follow', async () => {
    const { stage, toc, shadow, hrefs, settle } = await renderToc(
      `<div id="doc"><p>Text</p></div><au-toc id="toc" for="doc"></au-toc>`,
    );
    expect(toc).toHaveAttribute('empty');
    expect(shadow().querySelector('nav')).toBeNull();

    const added = stage.ownerDocument.createElement('h2');
    added.id = 'c';
    added.textContent = 'C';
    (stage.querySelector('#doc') as HTMLElement).append(added);
    await settle();
    expect(toc).not.toHaveAttribute('empty');
    expect(hrefs()).toEqual(['#c']);

    added.remove();
    await settle();
    expect(toc).toHaveAttribute('empty');
    expect(shadow().querySelector('nav')).toBeNull();
  });
});

describe('Given au-toc with changing for and selector', () => {
  it('AC-5.TC5 When selector is h2, Then h3 headings are not listed', async () => {
    const { hrefs } = await renderToc(FT.replace('for="doc"', 'for="doc" selector="h2"'));
    expect(hrefs()).toEqual(['#a', '#b']);
  });

  it('AC-5.TC5 When the selector is invalid, Then the host is empty', async () => {
    const { toc, settle } = await renderToc();
    toc.setAttribute('selector', 'h2[');
    await settle();
    expect(toc).toHaveAttribute('empty');
  });

  it('AC-5.TC5 When for matches nothing, Then empty; once the element exists and refresh() ran, Then it is listed; when for changes to doc, Then the FT headings are listed', async () => {
    const { stage, toc, hrefs, settle } = await renderToc(
      `<div id="doc"><h2 id="a">Alpha</h2><h3 id="a1">Alpha one</h3><h2 id="b">Beta</h2></div>
       <au-toc id="toc" for="nope"></au-toc>`,
    );
    expect(toc).toHaveAttribute('empty');

    const target = stage.ownerDocument.createElement('section');
    target.id = 'nope';
    target.innerHTML = '<h2 id="n1">Nope one</h2>';
    stage.append(target);
    await toc.refresh();
    await settle();
    expect(toc).not.toHaveAttribute('empty');
    expect(hrefs()).toEqual(['#n1']);

    toc.setAttribute('for', 'doc');
    await settle();
    expect(hrefs()).toEqual(['#a', '#a1', '#b']);
  });
});

describe('Given au-toc with an IntersectionObserver', () => {
  it('AC-5.TC6 When rendered with a root margin, Then the observer gets it and observes every heading', async () => {
    await renderToc(FT.replace('for="doc"', 'for="doc" root-margin="-64px 0px -60% 0px"'));
    expect(stub.instances).toHaveLength(1);
    const [observer] = stub.instances;
    expect(observer?.options.rootMargin).toBe('-64px 0px -60% 0px');
    expect(observer?.observed.map((element) => element.id)).toEqual(['a', 'a1', 'b']);
  });

  it('AC-5.TC6 When the callback runs, Then only the last heading at or above the line is current', async () => {
    const { stage, links, settle } = await renderToc(
      FT.replace('for="doc"', 'for="doc" root-margin="-64px 0px -60% 0px"'),
    );
    stubGeometry(stage, { a: -200, a1: 100, b: 300 });
    stub.instances[0]?.trigger();
    await settle();
    expect(links().map((link) => link.getAttribute('aria-current'))).toEqual([
      null,
      null,
      'location',
    ]);
    expect(links().map((link) => link.getAttribute('part'))).toEqual([
      'link',
      'link',
      'link link-current',
    ]);

    stubGeometry(stage, { a: 500, a1: 700, b: 900 });
    stub.instances[0]?.trigger();
    await settle();
    expect(links().filter((link) => link.hasAttribute('aria-current'))).toHaveLength(0);
  });
});

describe('Given au-toc teardown and a missing IntersectionObserver', () => {
  it('AC-5.TC7 When the host is removed, Then both observers disconnect and later changes do nothing', async () => {
    const mutationDisconnect = vi.spyOn(window.MutationObserver.prototype, 'disconnect');
    const { stage, toc, links, settle } = await renderToc();
    stubGeometry(stage, { a: -200, a1: -100, b: 100 });
    stub.instances[0]?.trigger();
    await settle();
    expect(links().map((link) => link.getAttribute('aria-current'))).toEqual([
      null,
      null,
      'location',
    ]);

    const disconnectsBefore = mutationDisconnect.mock.calls.length;
    toc.remove();
    await settle();
    expect(stub.instances[0]?.disconnectCalls).toBeGreaterThan(0);
    expect(mutationDisconnect.mock.calls.length).toBeGreaterThan(disconnectsBefore);

    const added = stage.ownerDocument.createElement('h2');
    added.id = 'late';
    added.textContent = 'Late';
    (stage.querySelector('#doc') as HTMLElement).append(added);
    await settle();
    expect(links()).toHaveLength(3);
  });

  it('AC-5.TC7 When IntersectionObserver does not exist, Then the list renders with nothing current and nothing throws', async () => {
    stub.remove();
    const { hrefs, links } = await renderToc();
    expect(hrefs()).toEqual(['#a', '#a1', '#b']);
    expect(links().filter((link) => link.hasAttribute('aria-current'))).toHaveLength(0);
  });
});
