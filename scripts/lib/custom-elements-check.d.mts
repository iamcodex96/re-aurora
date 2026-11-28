export interface CustomElementsManifestMember {
  name: string;
}
export interface CustomElementsManifestDeclaration {
  kind: string;
  name: string;
  customElement?: boolean;
  tagName?: string;
  attributes?: Array<CustomElementsManifestMember & { default?: string }>;
  events?: CustomElementsManifestMember[];
  members?: Array<CustomElementsManifestMember & { kind: string }>;
}
export interface CustomElementsManifest {
  schemaVersion: string;
  modules: Array<{
    kind: string;
    path: string;
    declarations?: CustomElementsManifestDeclaration[];
  }>;
}
export interface UndocumentedName {
  tag: string;
  kind: 'attribute' | 'event';
  name: string;
}
export function customElementDeclarations(
  manifest: CustomElementsManifest,
): CustomElementsManifestDeclaration[];
export function declaredTags(manifest: CustomElementsManifest): string[];
export function findUndocumented(
  manifest: CustomElementsManifest,
  readmes: Record<string, string>,
): UndocumentedName[];
