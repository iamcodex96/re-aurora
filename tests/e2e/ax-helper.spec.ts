import { expect, test } from '@playwright/test';
import { axNode } from './helpers/ax';
import { openModuleFixture } from './helpers/module-fixture';

test.describe('Browser AX tree helper', () => {
  test('Given a native button described by a span, When the AX node is read, Then it reports role, name and description', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<button id="native" aria-describedby="hint">Save</button><span id="hint">Saves the file</span>',
    );
    const handle = await page.locator('#native').elementHandle();
    expect(handle).not.toBeNull();

    const node = await axNode(page, handle!);

    expect(node.role).toBe('button');
    expect(node.name).toBe('Save');
    expect(node.description).toBe('Saves the file');
    expect(node.expanded).toBeUndefined();
  });

  test('Given the same button inside an open shadow root, When the AX node is read, Then it reports the same values', async ({
    page,
  }) => {
    await openModuleFixture(page, 'au-button', '<div id="host"></div>');
    await page.evaluate(() => {
      const root = (document.getElementById('host') as HTMLElement).attachShadow({ mode: 'open' });
      root.innerHTML =
        '<button id="inner" aria-describedby="hint">Save</button><span id="hint">Saves the file</span>';
    });
    const handle = await page.evaluateHandle(() =>
      (document.getElementById('host') as HTMLElement).shadowRoot?.getElementById('inner'),
    );

    const node = await axNode(page, handle.asElement()!);

    expect(node.role).toBe('button');
    expect(node.name).toBe('Save');
    expect(node.description).toBe('Saves the file');
  });

  test('Given a button that is an invoker of a popover, When the invoker is clicked, Then expanded changes from false to true (read from the AX tree)', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<button id="invoker" popovertarget="p">Open</button><div id="p" popover>Hi</div>',
    );
    const handle = (await page.locator('#invoker').elementHandle())!;

    expect((await axNode(page, handle)).expanded).toBe(false);
    await page.locator('#invoker').click();
    expect((await axNode(page, handle)).expanded).toBe(true);
  });

  test('Given a button outside an open modal dialog, When the AX node is read, Then it reports ignored with the activeModalDialog reason (toast spec R16)', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<button id="outside">Outside</button><button id="open">Open</button><dialog id="modal"><button id="inside">Inside</button></dialog>',
    );
    await page.locator('#open').evaluate(() => {
      (document.getElementById('modal') as HTMLDialogElement).showModal();
    });
    const outside = (await page.locator('#outside').elementHandle())!;
    const inside = (await page.locator('#inside').elementHandle())!;

    const outsideNode = await axNode(page, outside);
    const insideNode = await axNode(page, inside);

    expect(outsideNode.ignored).toBe(true);
    expect(outsideNode.ignoredReasons).toContain('activeModalDialog');
    expect(insideNode.ignored).toBe(false);
    expect(insideNode.ignoredReasons).toEqual([]);
  });
  test('Given a native button with pressed, haspopup, controls and disabled, When the AX node is read, Then it reports pressed, hasPopup, disabled and controls', async ({
    page,
  }) => {
    await openModuleFixture(
      page,
      'au-button',
      '<button id="native" aria-pressed="mixed" aria-haspopup="menu" aria-controls="m" disabled>Menu</button><ul id="m"><li>One</li></ul><button id="plain">Plain</button>',
    );
    const node = await axNode(page, (await page.locator('#native').elementHandle())!);

    expect(node.role).toBe('button');
    expect(node.pressed).toBe('mixed');
    expect(node.hasPopup).toBe('menu');
    expect(node.disabled).toBe(true);
    expect(node.controls).toEqual(['m']);

    const plain = await axNode(page, (await page.locator('#plain').elementHandle())!);
    expect(plain.pressed).toBeUndefined();
    expect(plain.hasPopup).toBeUndefined();
    expect(plain.disabled).toBe(false);
    expect(plain.controls).toEqual([]);
  });
});
