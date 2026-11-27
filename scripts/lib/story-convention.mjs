import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';

/** Every component has exactly these stories (docs/COMPONENT_CONVENTIONS.md, "Tests and stories"). */
export const REQUIRED_STORIES = ['Playground', 'Variants', 'Usage'];

const STORY_FILE = /\.stories\.(?:ts|tsx|js|mjs)$/;

function* walk(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else yield path;
  }
}

/** Component story files: `src/components/**\/stories/*.stories.*`. Foundations live elsewhere and are exempt. */
export function findComponentStoryFiles(root) {
  const components = join(root, 'src', 'components');
  try {
    return [...walk(components)]
      .filter((path) => STORY_FILE.test(path) && path.split(sep).at(-2) === 'stories')
      .sort();
  } catch {
    return [];
  }
}

/** Names of the value exports of a story module, read statically from its AST (the default export is the meta). */
export function exportedStoryNames(source, fileName = 'file.stories.ts') {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true);
  const names = [];
  const exported = (node) =>
    ts.canHaveModifiers(node) &&
    ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.ExportKeyword);
  const isDefault = (node) =>
    ts.getModifiers(node)?.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword);
  for (const node of file.statements) {
    if (ts.isVariableStatement(node) && exported(node)) {
      for (const declaration of node.declarationList.declarations) {
        if (ts.isIdentifier(declaration.name)) names.push(declaration.name.text);
      }
    } else if ((ts.isFunctionDeclaration(node) || ts.isClassDeclaration(node)) && exported(node)) {
      if (node.name && !isDefault(node)) names.push(node.name.text);
    } else if (ts.isEnumDeclaration(node) && exported(node)) {
      names.push(node.name.text);
    } else if (
      ts.isExportDeclaration(node) &&
      !node.isTypeOnly &&
      node.exportClause &&
      ts.isNamedExports(node.exportClause)
    ) {
      for (const specifier of node.exportClause.elements) {
        if (!specifier.isTypeOnly && specifier.name.text !== 'default') {
          names.push(specifier.name.text);
        }
      }
    }
  }
  return names;
}

/** Returns `{ file, extra, missing }` for every component story file that does not export exactly the three stories. */
export function checkStoryConvention(root) {
  const errors = [];
  for (const path of findComponentStoryFiles(root)) {
    const names = exportedStoryNames(readFileSync(path, 'utf8'), path);
    const extra = names.filter((name) => !REQUIRED_STORIES.includes(name));
    const missing = REQUIRED_STORIES.filter((name) => !names.includes(name));
    if (extra.length || missing.length) {
      errors.push({ file: relative(root, path).split(sep).join('/'), extra, missing });
    }
  }
  return errors;
}

export function formatStoryConventionErrors(errors) {
  const lines = errors.map(({ file, extra, missing }) => {
    const parts = [];
    if (extra.length) parts.push(`unexpected stories: ${extra.join(', ')}`);
    if (missing.length) parts.push(`missing stories: ${missing.join(', ')}`);
    return `- ${file}: ${parts.join('; ')}`;
  });
  return [
    `Story convention check failed. Every component story file must export exactly ${REQUIRED_STORIES.join(', ')}.`,
    ...lines,
    'Fold extra material into a numbered section of Usage. See docs/COMPONENT_CONVENTIONS.md, "Tests and stories".',
  ].join('\n');
}
