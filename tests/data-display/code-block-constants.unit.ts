import { describe, expect, it } from 'vitest';
import {
  CODE_BLOCK_ANNOUNCE_KEY,
  CODE_BLOCK_DEFAULT_CODE_LABEL,
  CODE_BLOCK_DEFAULT_COPIED_LABEL,
  CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL,
  CODE_BLOCK_DEFAULT_COPY_LABEL,
  CODE_BLOCK_FEEDBACK_DURATION,
  CODE_BLOCK_HIGHLIGHT_MAX_LENGTH,
  CODE_TOKEN_SCOPE,
} from '../../src/components/data-display/au-code-block/au-code-block.constants';

describe('Given the au-code-block constants module (spec phase5-step6-code-block, section 4)', () => {
  it('AC-6.CBU6 When read, Then CODE_TOKEN_SCOPE holds exactly the 18 scopes, each a valid part-name suffix', () => {
    expect(Object.values(CODE_TOKEN_SCOPE).sort()).toEqual(
      [
        'comment',
        'keyword',
        'tag',
        'string',
        'inserted',
        'number',
        'constant',
        'regexp',
        'attribute',
        'function',
        'type',
        'builtin',
        'deleted',
        'variable',
        'property',
        'operator',
        'punctuation',
        'meta',
      ].sort(),
    );
    expect(Object.values(CODE_TOKEN_SCOPE)).toHaveLength(18);
    for (const scope of Object.values(CODE_TOKEN_SCOPE)) {
      expect(scope).toMatch(/^[a-z][a-z0-9-]{0,31}$/);
    }
  });

  it('AC-6.CBU6 When read, Then the limits, announce key and default labels have the specified values', () => {
    expect(CODE_BLOCK_FEEDBACK_DURATION).toBe(2000);
    expect(CODE_BLOCK_HIGHLIGHT_MAX_LENGTH).toBe(100000);
    expect(CODE_BLOCK_ANNOUNCE_KEY).toBe('au-code-block:copy');
    expect(CODE_BLOCK_DEFAULT_COPY_LABEL).toBe('Copy');
    expect(CODE_BLOCK_DEFAULT_COPIED_LABEL).toBe('Copied');
    expect(CODE_BLOCK_DEFAULT_COPY_FAILED_LABEL).toBe('Copy failed');
    expect(CODE_BLOCK_DEFAULT_CODE_LABEL).toBe('Code');
  });
});
