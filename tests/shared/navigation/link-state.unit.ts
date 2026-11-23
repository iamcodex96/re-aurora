import { describe, expect, it } from 'vitest';
import {
  NEW_TAB_DEFAULT_LABEL,
  NEW_TAB_ICON_PATHS,
  resolveLinkState,
} from '../../../src/shared/navigation';

const base = {
  href: undefined as unknown,
  target: undefined as unknown,
  rel: undefined as unknown,
  newTabLabel: undefined as unknown,
  unavailable: false,
};

const UNAVAILABLE = { role: 'link', 'aria-disabled': 'true' };

describe('Given resolveLinkState', () => {
  it('AC-5.N4 When href is undefined, "", "   " or 1, Then isLink is false and the attributes are the unavailable form', () => {
    for (const href of [undefined, '', '   ', 1, null]) {
      const state = resolveLinkState({ ...base, href });
      expect(state.isLink, String(href)).toBe(false);
      expect(state.attributes, String(href)).toEqual(UNAVAILABLE);
    }
  });

  it('AC-5.N4 When href is "/docs" and the link is available, Then isLink is true and the attributes are exactly { href }', () => {
    const state = resolveLinkState({ ...base, href: '/docs' });
    expect(state.isLink).toBe(true);
    expect(state.attributes).toEqual({ href: '/docs' });
  });

  it('AC-5.N4 When href is " /x ", Then attributes.href is kept as written', () => {
    expect(resolveLinkState({ ...base, href: ' /x ' }).attributes.href).toBe(' /x ');
  });

  it('AC-5.N5 When target is " _BLANK " and rel is "Author", Then target is trimmed, rel gets noopener noreferrer and the new-tab text is the default', () => {
    const state = resolveLinkState({ ...base, href: '/x', target: ' _BLANK ', rel: 'Author' });
    expect(state.attributes).toEqual({
      href: '/x',
      target: '_BLANK',
      rel: 'author noopener noreferrer',
    });
    expect(state.opensNewTab).toBe(true);
    expect(state.newTabText).toBe('(opens in a new tab)');
    expect(state.newTabText).toBe(NEW_TAB_DEFAULT_LABEL);
  });

  it('AC-5.N5 When target is "_self" and there is no rel, Then there is no rel, and no new tab', () => {
    const state = resolveLinkState({ ...base, href: '/x', target: '_self' });
    expect(state.attributes).toEqual({ href: '/x', target: '_self' });
    expect(state.opensNewTab).toBe(false);
    expect(state.newTabText).toBeNull();
  });

  it('AC-5.N5 When target is blank, Then there is no target key', () => {
    const state = resolveLinkState({ ...base, href: '/x', target: '  ' });
    expect(state.attributes).toEqual({ href: '/x' });
    expect('target' in state.attributes).toBe(false);
  });

  it('AC-5.N6 When the link is unavailable with target _blank and a rel, Then only role and aria-disabled remain, and the new-tab indicator is kept', () => {
    const state = resolveLinkState({
      ...base,
      href: '/x',
      target: '_blank',
      rel: 'author',
      unavailable: true,
    });
    expect(state.attributes).toEqual(UNAVAILABLE);
    expect(state.opensNewTab).toBe(true);
    expect(state.newTabText).toBe(NEW_TAB_DEFAULT_LABEL);
  });

  it('AC-5.N7 When ariaLabel is " GitHub " and the target is _blank with a custom new-tab label, Then the label gets the text appended', () => {
    const state = resolveLinkState({
      ...base,
      href: '/x',
      target: '_blank',
      ariaLabel: ' GitHub ',
      newTabLabel: '(nouvel onglet)',
    });
    expect(state.ariaLabel).toBe('GitHub (nouvel onglet)');
    expect(state.newTabText).toBe('(nouvel onglet)');
  });

  it('AC-5.N7 When newTabLabel is blank, Then the new-tab text is the default', () => {
    const state = resolveLinkState({ ...base, href: '/x', target: '_blank', newTabLabel: '  ' });
    expect(state.newTabText).toBe(NEW_TAB_DEFAULT_LABEL);
  });

  it('AC-5.N7 When there is no target, Then ariaLabel is the trimmed label alone; when it is blank, Then it is null', () => {
    expect(resolveLinkState({ ...base, href: '/x', ariaLabel: ' GitHub ' }).ariaLabel).toBe(
      'GitHub',
    );
    expect(resolveLinkState({ ...base, href: '/x', ariaLabel: '  ' }).ariaLabel).toBeNull();
    expect(resolveLinkState({ ...base, href: '/x' }).ariaLabel).toBeNull();
  });

  it('AC-5.N7 Then NEW_TAB_ICON_PATHS equals the three path data strings au-button has always rendered', () => {
    expect(NEW_TAB_ICON_PATHS).toEqual([
      'M15 3h6v6',
      'M10 14 21 3',
      'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
    ]);
  });
});
