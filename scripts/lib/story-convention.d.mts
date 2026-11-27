export const REQUIRED_STORIES: readonly string[];
export interface StoryConventionError {
  file: string;
  extra: string[];
  missing: string[];
}
export function findComponentStoryFiles(root: string): string[];
export function exportedStoryNames(source: string, fileName?: string): string[];
export function checkStoryConvention(root: string): StoryConventionError[];
export function formatStoryConventionErrors(errors: StoryConventionError[]): string;
