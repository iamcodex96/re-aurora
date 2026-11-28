import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const source = readFileSync(
  resolve(root, 'src/components/data-display/au-chip/au-chip.tsx'),
  'utf8',
);

describe('Given au-chip.tsx', () => {
  it('AC-8.FC2 When it is scanned, Then it declares no deepActiveElement method and imports deepActiveElement from shared/focus', () => {
    expect(source).not.toMatch(
      /\bprivate\s+deepActiveElement\s*\(|\bdeepActiveElement\s*\(\s*\)\s*:/,
    );
    expect(source).toMatch(
      /import\s*\{[^}]*\bdeepActiveElement\b[^}]*\}\s*from\s*['"](?:\.\.\/)+shared\/focus['"]/,
    );
  });
});
