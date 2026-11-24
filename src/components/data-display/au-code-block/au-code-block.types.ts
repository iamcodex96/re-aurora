import type { CODE_TOKEN_SCOPE } from './au-code-block.constants';

export interface CodeToken {
  text: string;
  scope?: string;
}

export interface CodeHighlightRequest {
  /** The normalized code, exactly what is displayed and copied. */
  code: string;
  /** The effective language, `''` when none. */
  language: string;
  /** Aborted when this result is no longer wanted. */
  signal: AbortSignal;
}

export type CodeHighlightResult = readonly CodeToken[] | null | undefined;

export type CodeHighlighter = (
  request: CodeHighlightRequest,
) => CodeHighlightResult | PromiseLike<CodeHighlightResult>;

export type CodeTokenScope = (typeof CODE_TOKEN_SCOPE)[keyof typeof CODE_TOKEN_SCOPE];

export type CodeCopyState = 'copied' | 'failed';
