import { describe, expect, it } from 'vitest';
import { matchesStoryIdentity, normalizeStoryLabel } from '../e2e/helpers/storybook-identity';

describe('Given Storybook story identity matching', () => {
  it('When an exported story name is displayed in title case, Then casing differences do not prevent resolution', () => {
    expect(
      matchesStoryIdentity(
        {
          id: 'foundations-design-tokens--color-tokens',
          type: 'story',
          title: 'Foundations/Design tokens',
          name: 'Color Tokens',
        },
        { title: 'Foundations/Design tokens', name: 'Color tokens' },
      ),
    ).toBe(true);
  });

  it('When index metadata is incomplete, Then the normalized generated ID can resolve the story', () => {
    expect(
      matchesStoryIdentity(
        { id: 'foundations-design-tokens--color-tokens', type: 'story' },
        { title: 'Foundations/Design tokens', name: 'Color tokens' },
      ),
    ).toBe(true);
  });

  it('When punctuation and accents differ, Then labels still match consistently', () => {
    expect(normalizeStoryLabel('Résumé / Design-Tokens')).toBe('resumedesigntokens');
  });

  it('When an index entry is a docs page, Then it is not treated as a story', () => {
    expect(
      matchesStoryIdentity(
        {
          id: 'foundations-design-tokens--color-tokens',
          type: 'docs',
          title: 'Foundations/Design tokens',
          name: 'Color Tokens',
        },
        { title: 'Foundations/Design tokens', name: 'Color tokens' },
      ),
    ).toBe(false);
  });
});
