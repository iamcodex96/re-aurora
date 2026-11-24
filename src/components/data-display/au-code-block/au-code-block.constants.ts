/** Closed set of token scopes that have a published part name and a default color (spec D6). */
export const CODE_TOKEN_SCOPE = {
  comment: 'comment',
  keyword: 'keyword',
  tag: 'tag',
  string: 'string',
  inserted: 'inserted',
  number: 'number',
  constant: 'constant',
  regexp: 'regexp',
  attribute: 'attribute',
  function: 'function',
  type: 'type',
  builtin: 'builtin',
  deleted: 'deleted',
  variable: 'variable',
  property: 'property',
  operator: 'operator',
  punctuation: 'punctuation',
  meta: 'meta',
} as const;

/** How long the copy feedback (state, status text and icon) stays, in milliseconds. */
export const CODE_BLOCK_FEEDBACK_DURATION = 2000;

/** Code longer than this (UTF-16 units) is never passed to the highlighter (spec D14). */
export const CODE_BLOCK_HIGHLIGHT_MAX_LENGTH = 100000;

/** The dedupe key of the copy announcement (foundations F11). */
export const CODE_BLOCK_ANNOUNCE_KEY = 'au-code-block:copy';

export const CODE_BLOCK_DEFAULT_COPY_LABEL = 'Copy';
export const CODE_BLOCK_DEFAULT_COPIED_LABEL = 'Copied';
export const CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL = 'Copy failed';
export const CODE_BLOCK_DEFAULT_CODE_LABEL = 'Code';

export type {
  CodeCopyState,
  CodeHighlightRequest,
  CodeHighlightResult,
  CodeHighlighter,
  CodeToken,
  CodeTokenScope,
} from './au-code-block.types';
