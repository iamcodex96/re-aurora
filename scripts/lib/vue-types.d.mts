export function tagToInterfaceName(tag: string): string;
export function renderVueTypes(
  tags: readonly string[],
  options: { componentsModule: string; source: string },
): string;
export function declaredVueTags(text: string): string[];
