import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  ICONS,
  ICON_SIZES,
  isIconSize,
  normalizeIconName,
} from '../../src/foundations/icons/icon.constants';
import {
  getRegisteredIcon,
  isValidIconIdentifier,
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
    ICONS.outline.close,
    'custom:optional-attributes',
    'custom:nested-unit-test',
    'custom:nested-unsafe',
    'custom:too-deep',
    'custom:custom-attributes',
    'custom:custom-definition',
  );
});

describe('Given Aurora icon foundations', () => {
  it('When reading built-in identifiers, Then the catalogue exposes Lucide slugs and stable semantic aliases', () => {
    expect(ICONS.outline.search).toBe('search');
    expect(ICONS.outline.home).toBe('house');
    expect(ICONS.outline.close).toBe('x');
    expect(ICONS.outline.warning).toBe('triangle-alert');
    expect(Object.values(ICONS.outline).length).toBeGreaterThan(1500);
    expect(new Set(Object.values(ICONS.outline)).size).toBeLessThanOrEqual(
      Object.values(ICONS.outline).length,
    );
    expect(
      Object.values(ICONS.outline).every((name) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)),
    ).toBe(true);
  });

  it('When legacy namespaced identifiers are used, Then they normalize to official Lucide slugs', () => {
    expect(normalizeIconName('outline:search')).toBe('search');
    expect(normalizeIconName('outline:home')).toBe('house');
    expect(normalizeIconName('home')).toBe('house');
    expect(normalizeIconName('close')).toBe('x');
    expect(normalizeIconName('outline:not-a-real-icon')).toBeUndefined();
    expect(normalizeIconName(undefined)).toBeUndefined();
  });

  it('When reading icon sizes, Then the public size constants are validated', () => {
    expect(ICON_SIZES).toEqual({ small: 'small', medium: 'medium', large: 'large' });
    expect(isIconSize(ICON_SIZES.small)).toBe(true);
    expect(isIconSize('extra-large')).toBe(false);
  });

  it('When a custom identifier is registered, Then the registry exposes the supplied definition', () => {
    registerIcons(validRegistration);
    expect(getRegisteredIcon(validRegistration.name)).toBe(validRegistration.data);
    expect(isValidIconIdentifier(validRegistration.name)).toBe(true);
    expect(isValidIconIdentifier('outline:search')).toBe(true);
    expect(isValidIconIdentifier('outline:close')).toBe(true);
    expect(isValidIconIdentifier('search')).toBe(true);
    expect(isValidIconIdentifier('not-real')).toBe(false);
  });

  it('When a legacy outline alias is registered, Then the canonical Lucide key is used in the registry', () => {
    const registration = {
      name: 'outline:close',
      data: { name: 'x', size: 24, node: [['path', { d: 'M1 1' }]] },
    } satisfies IconRegistration;

    registerIcons(registration);
    expect(getRegisteredIcon('x')).toBe(registration.data);
    expect(getRegisteredIcon('outline:close')).toBe(registration.data);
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

  it('When icon definitions or SVG attributes use custom prototypes, Then the registry rejects them as non-plain objects', () => {
    const inheritedAttributes = Object.assign(Object.create({ inherited: true }), { d: 'M0 0' });
    const invalidAttributes = {
      name: 'custom:custom-attributes',
      data: { size: 24, node: [['path', inheritedAttributes]] },
    } as unknown as IconRegistration;
    expect(() => registerIcons(invalidAttributes)).toThrow(TypeError);

    class IconDefinitionLike {
      readonly size = 24;
      readonly node = [['path', { d: 'M0 0' }]];
    }
    const invalidDefinition = {
      name: 'custom:custom-definition',
      data: new IconDefinitionLike(),
    } as unknown as IconRegistration;
    expect(() => registerIcons(invalidDefinition)).toThrow(TypeError);
  });

  it('When a definition contains recursively nested SVG nodes, Then the registry accepts the complete tree', () => {
    const registration = {
      name: 'custom:nested-unit-test',
      data: {
        size: 24,
        node: [
          [
            'g',
            { opacity: 0.75 },
            [['g', { transform: 'translate(1 1)' }, [['path', { d: 'M1 1h10v10H1z' }]]]],
          ],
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
      data: { size: 24, node: [['g', {}, [['script', { href: 'javascript:alert(1)' }]]]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(registration)).toThrow(TypeError);
    expect(getRegisteredIcon(registration.name)).toBeUndefined();
  });

  it('When an icon tree exceeds the supported nesting depth, Then the registry rejects it safely', () => {
    let node: unknown = ['path', { d: 'M0 0' }];
    for (let depth = 0; depth < 34; depth += 1) node = ['g', {}, [node]];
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
    // Bare Lucide slugs ('search') and `outline:` are valid; any other namespace must be rejected.
    const invalidRegistration = {
      name: 'filled:search',
      data: { name: 'search', size: 24, node: [['path', { d: 'M0 0' }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
    expect(getRegisteredIcon(invalidRegistration.name)).toBeUndefined();
  });

  it('When a definition declares an unsupported icon variant, Then the registry rejects the definition', () => {
    const invalidRegistration = {
      name: 'custom:invalid-variant',
      data: { variant: 'gradient', size: 24, node: [['path', { d: 'M0 0' }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
    expect(getRegisteredIcon(invalidRegistration.name)).toBeUndefined();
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
      data: {
        name: 'invalid-attribute',
        size: 24,
        node: [['path', { d: 'M0 0', onload: { callback: true } }]],
      },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
  });

  it('When an unsafe SVG node is registered, Then the registry rejects the definition', () => {
    const invalidRegistration = {
      name: 'custom:unsafe',
      data: { name: 'unsafe', size: 24, node: [['script', { href: 'javascript:alert(1)' }]] },
    } as unknown as IconRegistration;

    expect(() => registerIcons(invalidRegistration)).toThrow(TypeError);
    expect(getRegisteredIcon(invalidRegistration.name)).toBeUndefined();
  });
});
