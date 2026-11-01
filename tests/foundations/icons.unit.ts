import { afterEach, describe, expect, it, vi } from 'vitest';
import { Search } from '@lucide/icons';
import { ICONS, ICON_SIZES, isIconSize } from '../../src/foundations/icons/icon.constants';
import {
  getRegisteredIcon,
  registerIcons,
  subscribeToIconRegistry,
  unregisterIcons,
} from '../../src/foundations/icons/icon-registry';
import type { IconRegistration } from '../../src/foundations/icons/icon.types';

const validRegistration = {
  name: 'custom:unit-test',
  data: {
    name: 'unit-test',
    size: 24,
    node: [['path', { d: 'M2 2h20v20H2z' }]],
  },
} satisfies IconRegistration;

afterEach(() => {
  unregisterIcons(
    validRegistration.name,
    ICONS.outline.search,
    'custom:optional-attributes',
    'custom:nested-unit-test',
    'custom:nested-unsafe',
    'custom:too-deep',
  );
});

describe('Given Aurora icon foundations', () => {
  it('When reading built-in icon identifiers, Then each identifier is stable and namespaced', () => {
    expect(ICONS.outline.search).toBe('outline:search');
    expect(ICONS.outline.close).toBe('outline:close');
    expect(Object.values(ICONS.outline)).toHaveLength(63);
    expect(new Set(Object.values(ICONS.outline)).size).toBe(63);
    expect(Object.values(ICONS.outline).every((name) => name.startsWith('outline:'))).toBe(true);
  });

  it('When reading icon sizes, Then the public size constants are validated', () => {
    expect(ICON_SIZES).toEqual({ small: 'small', medium: 'medium', large: 'large' });
    expect(isIconSize(ICON_SIZES.small)).toBe(true);
    expect(isIconSize('extra-large')).toBe(false);
  });

  it('When icons are registered, Then the registry exposes the supplied definition', () => {
    registerIcons(validRegistration);

    expect(getRegisteredIcon(validRegistration.name)).toBe(validRegistration.data);
  });

  it('When Lucide data omits optional name metadata, Then it can still be registered by its Aurora identifier', () => {
    const registration = {
      name: ICONS.outline.search,
      data: Search,
    } satisfies IconRegistration;

    registerIcons(registration);

    expect(getRegisteredIcon(ICONS.outline.search)).toBe(Search);
  });

  it('When icon nodes contain undefined optional SVG attributes, Then the registry accepts the data', () => {
    const registration = {
      name: 'custom:optional-attributes',
      data: {
        size: 24,
        node: [['path', { d: 'M2 2h20v20H2z', fill: undefined }]],
      },
    } satisfies IconRegistration;

    expect(() => registerIcons(registration)).not.toThrow();
    expect(getRegisteredIcon(registration.name)).toBe(registration.data);
  });


  it('When a definition contains recursively nested Lucide nodes, Then the registry accepts the complete tree', () => {
    const registration = {
      name: 'custom:nested-unit-test',
      data: {
        size: 24,
        node: [
          ['g', { opacity: 0.75 }, [
            ['g', { transform: 'translate(1 1)' }, [
              ['path', { d: 'M1 1h10v10H1z' }],
            ]],
          ]],
        ],
      },
    } satisfies IconRegistration;

    expect(() => registerIcons(registration)).not.toThrow();
    expect(getRegisteredIcon(registration.name)).toBe(registration.data);
    unregisterIcons(registration.name);
  });

  it('When a nested node contains an unsafe SVG element, Then the registry rejects the entire icon', () => {
    const registration = {
      name: 'custom:nested-unsafe',
      data: {
        size: 24,
        node: [['g', {}, [['script', { href: 'javascript:alert(1)' }]]]],
      },
    } as unknown as IconRegistration;

    expect(() => registerIcons(registration)).toThrow(TypeError);
    expect(getRegisteredIcon(registration.name)).toBeUndefined();
  });


  it('When an icon tree exceeds the supported nesting depth, Then the registry rejects it safely', () => {
    let node: unknown = ['path', { d: 'M0 0' }];
    for (let depth = 0; depth < 34; depth += 1) {
      node = ['g', {}, [node]];
    }
    const registration = {
      name: 'custom:too-deep',
      data: { size: 24, node: [node] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(registration)).toThrow(TypeError);
    expect(getRegisteredIcon(registration.name)).toBeUndefined();
  });

  it('When an icon is registered, Then connected consumers are notified only when the registry changes', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeToIconRegistry(listener);

    registerIcons(validRegistration);
    registerIcons(validRegistration);

    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();
    unregisterIcons(validRegistration.name);
    expect(listener).toHaveBeenCalledTimes(1);
  });


  it('When an icon uses an invalid identifier namespace, Then the registry rejects it', () => {
    const invalidRegistration = {
      name: 'search',
      data: { name: 'search', size: 24, node: [['path', { d: 'M0 0' }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
  });

  it('When invalid SVG dimensions are registered, Then the registry rejects the definition', () => {
    const invalidRegistration = {
      name: 'custom:invalid-size',
      data: { name: 'invalid-size', size: 0, node: [['path', { d: 'M0 0' }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
  });


  it('When an SVG attribute has a non-primitive value, Then the registry rejects the definition', () => {
    const invalidRegistration = {
      name: 'custom:invalid-attribute',
      data: { name: 'invalid-attribute', size: 24, node: [['path', { d: 'M0 0', onload: { callback: true } }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
  });

  it('When an unsafe SVG node is registered, Then the registry rejects the definition', () => {
    const invalidRegistration = {
      name: 'custom:unsafe',
      data: {
        name: 'unsafe',
        size: 24,
        node: [['script', { href: 'javascript:alert(1)' }]],
      },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
    expect(getRegisteredIcon(invalidRegistration.name)).toBeUndefined();
  });
});
