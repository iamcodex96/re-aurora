import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

/** The `"code"` members of every `interface AuCodeBlock { ... }` block (the element and the JSX one). */
function codeMembers(declarations: string): string[] {
  const members: string[] = [];
  for (const block of declarations.matchAll(/interface AuCodeBlock \{([\s\S]*?)\n {4}\}/g)) {
    for (const member of (block[1] ?? '').matchAll(/^\s*"code"\??:\s*([^;]+);/gm)) {
      members.push((member[1] ?? '').trim());
    }
  }
  return members;
}

describe('Given the generated types of au-code-block (spec phase5-step6-code-block, D2, DD-23)', () => {
  it('AC-6.CBU8 When src/components.d.ts is read, Then every au-code-block code member is typed unknown', () => {
    const declarations = readFileSync(resolve(root, 'src/components.d.ts'), 'utf8');
    const members = codeMembers(declarations);
    // The `AuCodeBlock` interface and its JSX attribute interface.
    expect(members.length).toBeGreaterThanOrEqual(2);
    expect(members.every((type) => type === 'unknown')).toBe(true);
  });

  it('AC-6.CBU8 When au-code-block.tsx is read, Then code is declared with no any and no eslint-disable', () => {
    const source = readFileSync(
      resolve(root, 'src/components/data-display/au-code-block/au-code-block.tsx'),
      'utf8',
    );
    const lines = source.split('\n');
    const index = lines.findIndex((line) => /@Prop\(\)\s+code\b/.test(line));
    expect(index).toBeGreaterThan(0);
    expect(lines[index]).not.toMatch(/\bany\b/);
    expect(lines[index - 1]).not.toMatch(/eslint-disable/);
  });
});
