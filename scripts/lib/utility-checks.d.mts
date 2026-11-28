export const UTILITY_BUDGETS: Readonly<Record<string, number>>;
export function gzipSize(content: string | Uint8Array): number;
export function splitTopLevel(css: string): string[];
export function checkLayerSplit(full: string, base: string, responsive: string): string[];
export function extractClassSelectors(css: string): string[];
export function compareClassSnapshot(
  actual: string[],
  snapshotText: string,
): { removed: string[]; added: string[] };
export function findBudgetOverruns(
  sizes: Record<string, number>,
  budgets?: Record<string, number>,
): Array<{ file: string; size: number; budget: number }>;
