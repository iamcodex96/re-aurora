export function lazyEntryCacheKey(
  module: { id: string; sourceCode: string },
  list?: (directory: string) => string[],
): string | undefined;

export function lazyEntryCachePlugin(): {
  name: string;
  configureVitest(context: {
    defineCacheKeyGenerator: (
      callback: (module: { id: string; sourceCode: string }) => string | undefined,
    ) => unknown;
  }): void;
};
