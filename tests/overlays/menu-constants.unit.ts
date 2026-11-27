import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  MENU_CLOSE_REASON,
  MENU_ITEM_TYPE,
  MENU_PLACEMENT,
  isMenuCloseReason,
  isMenuItemType,
} from '../../src/components/overlays/internal/menu';
import { POPOVER_PLACEMENT } from '../../src/components/overlays/au-popover/au-popover.constants';
import * as publicConstants from '../../src/components/overlays/au-menu/au-menu.constants';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

describe('Given the menu constants (spec phase5-step7, MN-D10 and MN-D12)', () => {
  it('AC-7.MNU2 When read, Then MENU_CLOSE_REASON is exactly the six reasons', () => {
    expect(MENU_CLOSE_REASON).toEqual({
      escape: 'escape',
      lightDismiss: 'light-dismiss',
      trigger: 'trigger',
      select: 'select',
      tab: 'tab',
      api: 'api',
    });
    expect(Object.values(MENU_CLOSE_REASON).sort()).toEqual(
      ['api', 'escape', 'light-dismiss', 'select', 'tab', 'trigger'].sort(),
    );
  });

  it('AC-7.MNU2 When read, Then MENU_ITEM_TYPE is exactly item, checkbox and radio', () => {
    expect(MENU_ITEM_TYPE).toEqual({ item: 'item', checkbox: 'checkbox', radio: 'radio' });
    expect(Object.keys(MENU_ITEM_TYPE)).toEqual(['item', 'checkbox', 'radio']);
  });

  it('AC-7.MNU2 When read, Then MENU_PLACEMENT equals the popover placement values', () => {
    expect(MENU_PLACEMENT).toEqual(POPOVER_PLACEMENT);
  });

  it('AC-7.MNU2 When the guards read values, Then they accept every member and reject the rest', () => {
    for (const value of Object.values(MENU_CLOSE_REASON)) {
      expect(isMenuCloseReason(value)).toBe(true);
    }
    for (const value of Object.values(MENU_ITEM_TYPE)) {
      expect(isMenuItemType(value)).toBe(true);
    }
    for (const value of ['', 'Item', 'bogus', undefined, null, 1]) {
      expect(isMenuCloseReason(value), String(value)).toBe(false);
      expect(isMenuItemType(value), String(value)).toBe(false);
    }
  });

  it('AC-7.MNU2 When the public constants module is read, Then it equals the shared module and has no runtime relative import', () => {
    expect(publicConstants.MENU_CLOSE_REASON).toEqual(MENU_CLOSE_REASON);
    expect(publicConstants.MENU_ITEM_TYPE).toEqual(MENU_ITEM_TYPE);
    expect(publicConstants.MENU_PLACEMENT).toEqual(MENU_PLACEMENT);
    expect(publicConstants.isMenuCloseReason('select')).toBe(true);
    expect(publicConstants.isMenuCloseReason('Select')).toBe(false);
    expect(publicConstants.isMenuItemType('radio')).toBe(true);
    expect(publicConstants.isMenuItemType(undefined)).toBe(false);
    const source = readFileSync(
      resolve(root, 'src/components/overlays/au-menu/au-menu.constants.ts'),
      'utf8',
    );
    const runtimeRelative = source
      .split('\n')
      .filter((line) => /\bfrom\s+['"]\./.test(line) && !/^\s*(export|import)\s+type\b/.test(line));
    expect(runtimeRelative).toEqual([]);
  });
});
