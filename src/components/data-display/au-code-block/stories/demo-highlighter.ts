import type { CodeHighlightRequest, CodeHighlightResult, CodeToken } from '../au-code-block.types';

/**
 * A tiny regex tokenizer for the stories. Aurora ships no highlighter: this file is stories only
 * and is never imported by the component. A real page would plug Shiki, Prism or its own tokenizer
 * in the same way (see the component README).
 */

type Rule = readonly [scope: string, pattern: string];

const STRING = `'(?:\\\\.|[^'\\\\\\n])*'|"(?:\\\\.|[^"\\\\\\n])*"|\`(?:\\\\.|[^\`\\\\])*\``;

const RULES: Readonly<Record<string, readonly Rule[]>> = {
  ts: [
    ['comment', '//[^\\n]*|/\\*[\\s\\S]*?\\*/'],
    ['string', STRING],
    ['number', '\\b\\d+(?:\\.\\d+)?\\b'],
    ['constant', '\\b(?:true|false|null|undefined)\\b'],
    [
      'keyword',
      '\\b(?:const|let|var|function|return|import|from|export|if|else|for|while|new|class|type|interface|await|async)\\b',
    ],
    ['function', '\\b[A-Za-z_$][\\w$]*(?=\\()'],
  ],
  bash: [
    ['comment', '(?<=^|\\s)#[^\\n]*'],
    ['string', STRING],
    ['variable', '\\$\\{?\\w+\\}?'],
    ['attribute', '(?<=\\s)--?[A-Za-z][\\w-]*'],
    ['keyword', '\\b(?:if|then|else|fi|for|do|done|export|exit)\\b'],
    ['function', '(?<=^[ \\t]*(?:\\$ )?)[\\w./-]+'],
  ],
  html: [
    ['comment', '<!--[\\s\\S]*?-->'],
    ['tag', '</?[A-Za-z][\\w-]*|/?>'],
    ['attribute', '(?<=\\s)[A-Za-z][\\w-]*(?==)'],
    ['string', STRING],
  ],
  diff: [
    ['comment', '^@@[^\\n]*'],
    ['inserted', '^\\+[^\\n]*'],
    ['deleted', '^-[^\\n]*'],
  ],
  regex: [['regexp', '/(?:\\\\.|\\[[^\\]]*\\]|[^/\\\\\\n])+/[dgimsuvy]*']],
};

const cache = new Map<string, RegExp>();

function patternFor(language: string): RegExp | undefined {
  const rules = RULES[language];
  if (!rules) return undefined;
  let pattern = cache.get(language);
  if (!pattern) {
    pattern = new RegExp(rules.map(([, source]) => `(${source})`).join('|'), 'gm');
    cache.set(language, pattern);
  }
  return pattern;
}

/** Splits `code` into scoped tokens for `ts`, `bash`, `html`, `diff` and `regex`; declines other languages. */
export function demoHighlighter({ code, language }: CodeHighlightRequest): CodeHighlightResult {
  const pattern = patternFor(language);
  const rules = RULES[language];
  if (!pattern || !rules) return null;
  const tokens: CodeToken[] = [];
  let last = 0;
  for (const match of code.matchAll(pattern)) {
    if (match[0] === '') continue;
    const index = match.index ?? 0;
    if (index > last) tokens.push({ text: code.slice(last, index) });
    const group = match.findIndex((value, position) => position > 0 && value !== undefined);
    tokens.push({ text: match[0], scope: rules[group - 1]?.[0] ?? 'meta' });
    last = index + match[0].length;
  }
  if (last < code.length) tokens.push({ text: code.slice(last) });
  return tokens;
}
