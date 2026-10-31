export interface StorybookStoryIdentity {
  readonly id?: string;
  readonly type?: string;
  readonly title?: string;
  readonly name?: string;
}

/** Normalize Storybook labels regardless of display-name casing or punctuation. */
export function normalizeStoryLabel(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Match a story by its public title/name pair. Generated IDs are only a fallback
 * for index formats where title/name metadata is absent or incomplete.
 */
export function matchesStoryIdentity(
  entry: StorybookStoryIdentity,
  expected: { readonly title: string; readonly name: string },
): boolean {
  if (entry.type !== 'story') return false;

  const expectedTitle = normalizeStoryLabel(expected.title);
  const expectedName = normalizeStoryLabel(expected.name);
  const titleMatches = normalizeStoryLabel(entry.title ?? '') === expectedTitle;
  const nameMatches = normalizeStoryLabel(entry.name ?? '') === expectedName;
  const idMatches = normalizeStoryLabel(entry.id ?? '') === `${expectedTitle}${expectedName}`;

  if (entry.title && entry.name) {
    return titleMatches && nameMatches;
  }

  return idMatches;
}
