import { describe, expect, it } from 'vitest';
import {
  AVATAR_DEFAULT_ICON,
  AVATAR_LOADING,
  AVATAR_MAX_INITIALS,
  AVATAR_SHAPE,
  AVATAR_SIZE,
  isAvatarLoading,
  isAvatarShape,
  isAvatarSize,
} from '../../src/components/data-display/au-avatar/au-avatar.constants';
import { ICONS } from '../../src/foundations/icons/icon.constants';

const REJECTED: unknown[] = ['', 'Medium', undefined];

describe('Given the au-avatar constants module (spec phase5-step6-divider-avatar, AV-D11)', () => {
  it('AC-6.AVU3 When read, Then AVATAR_SIZE holds exactly the five shared size names as literals', () => {
    expect(AVATAR_SIZE).toEqual({
      extraSmall: 'extraSmall',
      small: 'small',
      medium: 'medium',
      large: 'large',
      extraLarge: 'extraLarge',
    });
    expect(Object.keys(AVATAR_SIZE)).toEqual([
      'extraSmall',
      'small',
      'medium',
      'large',
      'extraLarge',
    ]);
  });

  it('AC-6.AVU3 When read, Then AVATAR_SHAPE and AVATAR_LOADING hold exactly their values', () => {
    expect(AVATAR_SHAPE).toEqual({ circle: 'circle', square: 'square' });
    expect(AVATAR_LOADING).toEqual({ lazy: 'lazy', eager: 'eager' });
  });

  it('AC-6.AVU3 When read, Then the default icon is user-round, a built-in outline icon, and at most 3 initials are kept', () => {
    expect(AVATAR_DEFAULT_ICON).toBe('user-round');
    expect(Object.values(ICONS.outline)).toContain(AVATAR_DEFAULT_ICON);
    expect(AVATAR_MAX_INITIALS).toBe(3);
  });

  it('AC-6.AVU3 When the guards read values, Then each accepts every value and rejects the rest', () => {
    for (const value of Object.values(AVATAR_SIZE)) expect(isAvatarSize(value)).toBe(true);
    for (const value of Object.values(AVATAR_SHAPE)) expect(isAvatarShape(value)).toBe(true);
    for (const value of Object.values(AVATAR_LOADING)) expect(isAvatarLoading(value)).toBe(true);
    for (const value of REJECTED) {
      expect(isAvatarSize(value)).toBe(false);
      expect(isAvatarShape(value)).toBe(false);
      expect(isAvatarLoading(value)).toBe(false);
    }
  });
});
