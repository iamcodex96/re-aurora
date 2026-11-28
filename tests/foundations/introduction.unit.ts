import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { ICONS } from '../../src/foundations/icons/icon.constants.generated';
import {
  exportedStoryNames,
  findComponentStoryFiles,
} from '../../scripts/lib/story-convention.mjs';

/**
 * Storybook landing page, source-level criteria (docs/specs/storybook-landing.md, AC-L1, L2, L6,
 * L10, L16, L29; docs/specs/storybook-landing-v2.md, AC-L33 to L36). Files are read inside each test, never at collection time, so a missing file
 * fails the one criterion that needs it. Nothing here imports `scripts/repair-storybook-config.mjs`:
 * it writes `.storybook/*` as soon as it is loaded, so it is read as text.
 */
const root = fileURLToPath(new URL('../..', import.meta.url));
const PREVIEW = '.storybook/preview.ts';
const REPAIR = 'scripts/repair-storybook-config.mjs';
const STORY = 'stories/Introduction.stories.ts';
const STYLES = 'stories/Introduction.scss';
const ROADMAP = 'docs/ROADMAP.md';

const read = (path: string): string => readFileSync(join(root, path), 'utf8');

/** Reads a file that the criterion is about, failing with a clear message when it is missing. */
function readRequired(path: string): string {
  expect(existsSync(join(root, path)), `${path} exists`).toBe(true);
  return read(path);
}

// ---------------------------------------------------------------------------------------------
// TypeScript AST helpers for the preview configuration
// ---------------------------------------------------------------------------------------------

type Node = ts.Node;

/** The text of the `preview` template literal inside `scripts/repair-storybook-config.mjs`. */
function previewTemplate(): string {
  const source = ts.createSourceFile(
    REPAIR,
    readRequired(REPAIR),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.JS,
  );
  let template: string | undefined;
  const visit = (node: Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'preview' &&
      node.initializer &&
      ts.isNoSubstitutionTemplateLiteral(node.initializer)
    ) {
      template = node.initializer.text;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  expect(template, `${REPAIR} declares \`const preview = \`...\``).toBeDefined();
  return template as string;
}

/** The object literal assigned to `const preview` in a preview configuration source. */
function previewObject(text: string): ts.ObjectLiteralExpression {
  const source = ts.createSourceFile('preview.ts', text, ts.ScriptTarget.Latest, true);
  let found: ts.ObjectLiteralExpression | undefined;
  const visit = (node: Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === 'preview' &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      found = node.initializer;
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  expect(found, '`const preview = { ... }` is declared').toBeDefined();
  return found as ts.ObjectLiteralExpression;
}

const keyName = (name: ts.PropertyName): string | undefined =>
  ts.isIdentifier(name) || ts.isStringLiteral(name) ? name.text : undefined;

/** Follows a property path through nested object literals. `undefined` when a step is missing. */
function property(object: ts.ObjectLiteralExpression, path: string[]): ts.Expression | undefined {
  let current: ts.Expression = object;
  for (const step of path) {
    if (!ts.isObjectLiteralExpression(current)) return undefined;
    const next: ts.ObjectLiteralElementLike | undefined = current.properties.find(
      (member) => ts.isPropertyAssignment(member) && keyName(member.name) === step,
    );
    if (!next || !ts.isPropertyAssignment(next)) return undefined;
    current = next.initializer;
  }
  return current;
}

/** The string literals of an array of strings (`['a', 'b']`). */
function stringArray(expression: ts.Expression | undefined): string[] | undefined {
  if (!expression || !ts.isArrayLiteralExpression(expression)) return undefined;
  const values: string[] = [];
  for (const element of expression.elements) {
    if (!ts.isStringLiteral(element)) return undefined;
    values.push(element.text);
  }
  return values;
}

/** The `value` of every `{ value, title }` item of a toolbar `items` array. */
function itemValues(expression: ts.Expression | undefined): string[] | undefined {
  if (!expression || !ts.isArrayLiteralExpression(expression)) return undefined;
  return expression.elements.map((element) => {
    if (!ts.isObjectLiteralExpression(element)) return '<not an object>';
    const value = property(element, ['value']);
    return value && ts.isStringLiteral(value) ? value.text : '<no value>';
  });
}

/** The keys of an object literal. */
function keys(expression: ts.Expression | undefined): string[] | undefined {
  if (!expression || !ts.isObjectLiteralExpression(expression)) return undefined;
  return expression.properties.flatMap((member) =>
    ts.isPropertyAssignment(member) ? [keyName(member.name) ?? '<computed>'] : ['<other>'],
  );
}

const THEME_ITEMS = ['system', 'default', 'dark', 'glass', 'minimal'];

describe('Given the Storybook landing page (docs/specs/storybook-landing.md)', () => {
  const previews: Array<[string, () => string]> = [
    [PREVIEW, () => readRequired(PREVIEW)],
    [`${REPAIR} (preview template)`, previewTemplate],
  ];

  it.each(previews)(
    'AC-L1 Given %s, When it is parsed, Then parameters.options.storySort.order is [Introduction, Foundations]',
    (_name, load) => {
      const preview = previewObject(load());
      const order = stringArray(property(preview, ['parameters', 'options', 'storySort', 'order']));
      expect(order, 'parameters.options.storySort.order is an array of strings').toEqual([
        'Introduction',
        'Foundations',
      ]);
    },
  );

  it.each(previews)(
    'AC-L2 Given %s, When it is parsed, Then colorScheme is a light/dark toolbar global, initialGlobals is exactly { theme }, the theme items are unchanged and the check-script anchors remain',
    (_name, load) => {
      const text = load();
      const preview = previewObject(text);

      expect(
        itemValues(property(preview, ['globalTypes', 'colorScheme', 'toolbar', 'items'])),
        'globalTypes.colorScheme.toolbar.items values',
      ).toEqual(['light', 'dark']);
      expect(itemValues(property(preview, ['globalTypes', 'theme', 'toolbar', 'items']))).toEqual(
        THEME_ITEMS,
      );

      const initial = property(preview, ['initialGlobals']);
      expect(keys(initial), 'initialGlobals keys').toEqual(['theme']);
      const theme = property(preview, ['initialGlobals', 'theme']);
      expect(theme && ts.isStringLiteral(theme) ? theme.text : undefined).toBe('default');

      // The assertions scripts/check-storybook-config.mjs already makes about preview.ts.
      expect(text).toContain("tags: ['autodocs']");
      expect(text).toContain("import './register-components.mjs'");
      expect(text).toMatch(/^\s*enableIconAutoload\(\)\s*;?\s*$/m);
    },
  );

  it('AC-L6 Given stories/Introduction.stories.ts, When it is parsed, Then its only value export is Introduction, titled Introduction, with !autodocs and its stylesheet, and it is not a component story file', () => {
    const source = readRequired(STORY);
    expect(exportedStoryNames(source, STORY)).toEqual(['Introduction']);
    expect(source).toMatch(/title:\s*'Introduction'/);
    expect(source).toMatch(/tags:\s*\[[^\]]*'!autodocs'[^\]]*\]/);
    expect(source).toMatch(/import\s+['"]\.\/Introduction\.scss['"]/);
    const componentStories = findComponentStoryFiles(root).map((path: string) =>
      path.replaceAll('\\', '/'),
    );
    expect(componentStories.some((path: string) => path.endsWith('/Introduction.stories.ts'))).toBe(
      false,
    );
  });

  it('AC-L10 Given every @re-code/aurora/<subpath> string in the story, When each is compared with package.json exports, Then ./<subpath> is an exports key and the package name matches', () => {
    const source = readRequired(STORY);
    const pkg = JSON.parse(read('package.json')) as {
      name: string;
      exports: Record<string, unknown>;
    };
    expect(pkg.name).toBe('@re-code/aurora');

    const subpaths = [...source.matchAll(/@re-code\/aurora\/([\w./-]+)/g)].map(([, subpath]) =>
      (subpath as string).replace(/\.+$/, ''),
    );
    // The install section shows these three entry points (spec section 2, row 2); none is skipped.
    expect(subpaths).toEqual(
      expect.arrayContaining(['styles.css', 'themes/glass.css', 'actions/au-button']),
    );
    for (const subpath of new Set(subpaths)) {
      expect(Object.keys(pkg.exports), `exports has ./${subpath}`).toContain(`./${subpath}`);
    }
  });

  it('AC-L16 Given the nine repository doc paths of the docs section, When each is resolved from the repository root, Then the file exists and the story names it', () => {
    const source = readRequired(STORY);
    const paths = [
      'README.md',
      'docs/THEMING.md',
      'docs/ACCESSIBILITY.md',
      'docs/TESTING.md',
      'docs/COMPONENT_CONVENTIONS.md',
      'docs/COMPONENT_CATALOG.md',
      'docs/EVENTS.md',
      'docs/ICONS.md',
      'docs/ROADMAP.md',
    ];
    for (const path of paths) {
      expect(source, `the story lists ${path}`).toContain(path);
      expect(existsSync(join(root, path)), `${path} exists at the repository root`).toBe(true);
    }
  });

  it('AC-L29 Given stories/Introduction.scss, When it is scanned, Then it has no hardcoded color, no var() literal fallback, no animation, and every transition uses the motion duration tokens', () => {
    const source = readRequired(STYLES);
    expect(source, 'the stylesheet is not empty').toContain('.aurora-introduction');
    expect(scssViolations(source)).toEqual([]);
  });

  it('AC-L33 Given stories/Introduction.scss, When it is scanned, Then it has no gradient, no theme or scheme selector, only the canvas token as background-image, only the backdrop token as backdrop-filter, and no literal px in a media query', () => {
    const source = readRequired(STYLES);
    expect(canvasRuleViolations(source)).toEqual([]);

    // D-L11 and D-L12 require both declarations, so an empty stylesheet cannot pass vacuously.
    const css = stripComments(source);
    const names = declarations(css).map(({ property: name }) => name);
    expect(names, 'a background-image declaration paints the canvas').toContain('background-image');
    expect(names, 'a backdrop-filter declaration blurs the panels').toContain('backdrop-filter');
    expect(names, 'the -webkit- twin of backdrop-filter is declared').toContain(
      '-webkit-backdrop-filter',
    );
  });

  it('AC-L33 Given a stylesheet that breaks each rule, When it is scanned, Then every break is reported (the scanner is not vacuous)', () => {
    const broken = `
      .a { background-image: linear-gradient(red, blue); }
      .b { background-image: none; }
      .c { backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
      [data-aurora-theme='glass'] .d { color: inherit; }
      [data-aurora-color-scheme=dark] .e { color: inherit; }
      @media (min-width: 768px) { .f { color: inherit; } }
    `;
    const found = canvasRuleViolations(broken).join('\n');
    expect(found).toContain('gradient(');
    expect(found).toContain('[data-aurora-theme');
    expect(found).toContain('[data-aurora-color-scheme');
    expect(found).toContain('background-image: none');
    expect(found).toContain('backdrop-filter: blur(4px)');
    expect(found).toContain('-webkit-backdrop-filter: blur(4px)');
    expect(found).toContain('px in @media');
    expect(canvasRuleViolations('.ok { background-image: var(--aurora-effect-canvas); }')).toEqual(
      [],
    );
  });

  it('AC-L34 Given stories/Introduction.scss, When its property names are scanned, Then it declares no physical left or right property and no left or right text-align or float', () => {
    const source = readRequired(STYLES);
    expect(physicalViolations(source)).toEqual([]);
    expect(source, 'the stylesheet is not empty').toContain('.aurora-introduction');
  });

  it('AC-L34 Given a stylesheet that uses physical properties, When it is scanned, Then each is reported (the scanner is not vacuous)', () => {
    const broken = `
      .a { margin-left: 1px; padding-right: 2px; left: 0; right: 0; border-left-color: red; border-right: 1px solid; }
      .b { text-align: left; float: right; }
    `;
    const found = physicalViolations(broken).join('\n');
    for (const name of [
      'margin-left',
      'padding-right',
      'left',
      'right',
      'border-left-color',
      'border-right',
      'text-align: left',
      'float: right',
    ]) {
      expect(found, `reports ${name}`).toContain(name);
    }
    expect(physicalViolations('.ok { margin-inline-start: 1px; text-align: start; }')).toEqual([]);
  });

  it('AC-L35 Given stories/Introduction.stories.ts, When it is scanned, Then it never uses variant="glass", every au-icon is decorative, and every domain, theme and principle icon is a Lucide name in ICONS.outline', () => {
    const source = readRequired(STORY);
    expect(source).not.toContain('variant="glass"');

    const tags = [...source.matchAll(/<au-icon\b[^>]*>/g)].map(([tag]) => tag);
    expect(tags.length, 'the template renders au-icon elements').toBeGreaterThan(0);
    for (const tag of tags) {
      expect(tag, 'au-icon is decorative').toMatch(/\bdecorative\b/);
    }

    const constants = iconConstants(source);
    expect(Object.keys(constants).sort(), 'the three icon constants of table 2.5').toEqual([
      'DOMAIN_ICONS',
      'PRINCIPLE_ICONS',
      'THEME_ICONS',
    ]);
    expect(constants['DOMAIN_ICONS']).toEqual([
      'mouse-pointer-click',
      'text-cursor-input',
      'bell',
      'layers',
      'compass',
      'layout-grid',
      'columns-2',
      'shapes',
    ]);
    expect(constants['THEME_ICONS']).toEqual(['sun', 'moon', 'sparkles', 'type']);
    expect(constants['PRINCIPLE_ICONS']).toEqual(['accessibility', 'flask-conical', 'timer-off']);

    const lucide = new Set<string>(Object.values(ICONS.outline));
    for (const name of Object.values(constants).flat()) {
      expect(lucide.has(name), `${name} is a value of ICONS.outline`).toBe(true);
    }
  });

  it('AC-L36 Given the status milestones in the story, When each label that starts with Phase <n> is compared with docs/ROADMAP.md, Then a "## Phase <n>" heading exists for it', () => {
    const source = readRequired(STORY);
    const roadmap = readRequired(ROADMAP);
    const labels = milestoneLabels(source);
    expect(labels.length, 'the story declares the MILESTONES constant with three labels').toBe(3);
    const phases = labels.flatMap((label) => {
      const match = /^Phase (\d+)\b/.exec(label);
      return match ? [match[1] as string] : [];
    });
    expect(phases.length, 'at least one milestone names a roadmap phase').toBeGreaterThan(0);
    for (const phase of phases) {
      expect(roadmap, `ROADMAP.md has "## Phase ${phase}"`).toMatch(
        new RegExp(`^## Phase ${phase}\\b`, 'm'),
      );
    }
  });
});

// ---------------------------------------------------------------------------------------------
// AC-L29 scanner
// ---------------------------------------------------------------------------------------------

/** The CSS named colors. `transparent`, `currentColor` and `inherit` are allowed and not listed. */
const NAMED_COLORS = new Set(
  (
    'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood ' +
    'cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray ' +
    'darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen ' +
    'darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue ' +
    'firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew ' +
    'hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan ' +
    'lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray ' +
    'lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue ' +
    'mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred ' +
    'midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid ' +
    'palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple ' +
    'rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue ' +
    'slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white ' +
    'whitesmoke yellow yellowgreen'
  ).split(' '),
);

/** Removes `/* ... *\/` and `// ...` comments. */
const stripComments = (source: string): string =>
  source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

/** Removes every `@media (forced-colors: ...) { ... }` block, where system colors are allowed. */
function stripForcedColors(source: string): string {
  let result = source;
  for (;;) {
    const start = result.search(/@media[^{]*forced-colors[^{]*\{/);
    if (start === -1) return result;
    let depth = 0;
    let end = result.indexOf('{', start);
    for (; end < result.length; end += 1) {
      if (result[end] === '{') depth += 1;
      else if (result[end] === '}') {
        depth -= 1;
        if (depth === 0) break;
      }
    }
    result = result.slice(0, start) + result.slice(end + 1);
  }
}

/** Every `property: value;` declaration (also Sass `$variable: value;`). */
function declarations(source: string): Array<{ property: string; value: string }> {
  return [...source.matchAll(/(^|[\s;{}])(\$?[a-z-]+)\s*:\s*([^;{}]+);/gi)].map((match) => ({
    property: (match[2] as string).toLowerCase(),
    value: (match[3] as string).trim(),
  }));
}

/** The list of rule breaks found in a stylesheet (empty when it follows D-L10 and AC-L29). */
function scssViolations(raw: string): string[] {
  const source = stripForcedColors(stripComments(raw));
  const found: string[] = [];

  for (const hex of source.matchAll(/#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{4}|[0-9a-f]{3})\b/gi)) {
    found.push(`hex color ${hex[0]}`);
  }
  for (const fn of source.matchAll(/\b(rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi)) {
    found.push(`color function ${fn[0]}`);
  }
  // A fallback that is not itself a var() is a literal: `var(--x, #fff)`, `var(--x, 4px)`.
  for (const fallback of source.matchAll(/var\(\s*--[\w-]+\s*,(?!\s*var\()[^)]*\)/g)) {
    found.push(`literal fallback ${fallback[0]}`);
  }
  if (/@keyframes/.test(source)) found.push('@keyframes');
  if (/(^|[^\w-])animation(-[a-z]+)*\s*:/m.test(source)) found.push('animation');

  for (const { property: name, value } of declarations(source)) {
    // Custom property names inside var(--name) and quoted strings are not colors.
    const words = value
      .replace(/var\(\s*--[\w-]+/g, 'var(')
      .replace(/(['"]).*?\1/g, '')
      .match(/[a-z]+/gi);
    for (const word of words ?? []) {
      if (NAMED_COLORS.has(word.toLowerCase())) found.push(`named color ${word} in ${name}`);
    }
    if (name === 'transition' || name === 'transition-duration') {
      if (!value.includes('var(--aurora-motion-duration-')) {
        found.push(`${name} without var(--aurora-motion-duration-*): ${value}`);
      }
    }
  }
  return found;
}

// ---------------------------------------------------------------------------------------------
// AC-L33 to AC-L36 scanners (docs/specs/storybook-landing-v2.md)
// ---------------------------------------------------------------------------------------------

/** The v2 source rules for the canvas and the panels (D-L11, D-L12), as a list of breaks. */
function canvasRuleViolations(raw: string): string[] {
  const source = stripComments(raw);
  const found: string[] = [];
  if (/gradient\(/.test(source)) found.push('gradient(');
  if (/\[data-aurora-theme/.test(source)) found.push('[data-aurora-theme selector');
  if (/\[data-aurora-color-scheme/.test(source)) found.push('[data-aurora-color-scheme selector');

  for (const { property: name, value } of declarations(source)) {
    if (name === 'background-image' && value !== 'var(--aurora-effect-canvas)') {
      found.push(`${name}: ${value}`);
    }
    if (
      (name === 'backdrop-filter' || name === '-webkit-backdrop-filter') &&
      value !== 'var(--aurora-effect-surface-backdrop)'
    ) {
      found.push(`${name}: ${value}`);
    }
  }
  for (const query of source.matchAll(/@media[^{]*\{/g)) {
    if (/\d(\.\d+)?px/.test(query[0])) found.push(`px in @media: ${query[0].trim()}`);
  }
  return found;
}

/** Physical-direction properties and values (D-L24), as a list of breaks. */
function physicalViolations(raw: string): string[] {
  const found: string[] = [];
  for (const { property: name, value } of declarations(stripComments(raw))) {
    if (
      name === 'left' ||
      name === 'right' ||
      name === 'margin-left' ||
      name === 'margin-right' ||
      name === 'padding-left' ||
      name === 'padding-right' ||
      name.startsWith('border-left') ||
      name.startsWith('border-right')
    ) {
      found.push(name);
    }
    if ((name === 'text-align' || name === 'float') && /^(left|right)$/i.test(value)) {
      found.push(`${name}: ${value}`);
    }
  }
  return found;
}

/** `const NAME = [...]` or `const NAME = {...}` initializers of the story, found by name. */
function constantInitializer(source: string, name: string): ts.Expression | undefined {
  const file = ts.createSourceFile(STORY, source, ts.ScriptTarget.Latest, true);
  let found: ts.Expression | undefined;
  const visit = (node: Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === name &&
      node.initializer
    ) {
      found = ts.isAsExpression(node.initializer) ? node.initializer.expression : node.initializer;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
}

/** The icon names of every `*_ICONS` object constant: the string values of its properties. */
function iconConstants(source: string): Record<string, string[]> {
  const file = ts.createSourceFile(STORY, source, ts.ScriptTarget.Latest, true);
  const result: Record<string, string[]> = {};
  const visit = (node: Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text.endsWith('_ICONS')
    ) {
      const initializer = constantInitializer(source, node.name.text);
      result[node.name.text] =
        initializer && ts.isObjectLiteralExpression(initializer)
          ? initializer.properties.flatMap((member) =>
              ts.isPropertyAssignment(member) && ts.isStringLiteral(member.initializer)
                ? [member.initializer.text]
                : [],
            )
          : [];
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return result;
}

/** The first string of every entry of the `MILESTONES` array constant. */
function milestoneLabels(source: string): string[] {
  const initializer = constantInitializer(source, 'MILESTONES');
  if (!initializer || !ts.isArrayLiteralExpression(initializer)) return [];
  return initializer.elements.flatMap((element) => {
    const first = ts.isArrayLiteralExpression(element) ? element.elements[0] : undefined;
    return first && ts.isStringLiteral(first) ? [first.text] : [];
  });
}
