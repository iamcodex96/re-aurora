import { describe, expect, it } from 'vitest';
import {
  declaredTags,
  findUndocumented,
  type CustomElementsManifest,
} from '../../scripts/lib/custom-elements-check.mjs';

/**
 * Spec: docs/specs/phase5-step8-foundations.md, section 6 (CE-D5 b). The pure function behind
 * `scripts/check-custom-elements.mjs`: every attribute and event name of the manifest has to appear
 * in the component's README.
 */
const manifest: CustomElementsManifest = {
  schemaVersion: '2.1.0',
  modules: [
    {
      kind: 'javascript-module',
      path: 'x-a.tsx',
      declarations: [
        {
          kind: 'class',
          customElement: true,
          tagName: 'x-a',
          name: 'XA',
          attributes: [{ name: 'size' }],
          events: [{ name: 'x-change' }],
        },
      ],
    },
  ],
};

describe('AC-8.CE3 Given a manifest fixture and the READMEs of its components', () => {
  it('AC-8.CE3 When the README of x-a lacks x-change, Then exactly that event is reported', () => {
    expect(findUndocumented(manifest, { 'x-a': '# x-a\n\n| `size` | `string` |\n' })).toEqual([
      { tag: 'x-a', kind: 'event', name: 'x-change' },
    ]);
  });

  it('AC-8.CE3 When the README names every attribute and event, Then nothing is reported', () => {
    expect(
      findUndocumented(manifest, { 'x-a': '# x-a\n\n`size`\n\nFires `x-change` on input.\n' }),
    ).toEqual([]);
  });

  it('AC-8.CE3 When a README is missing, Then every attribute and event of the tag is reported', () => {
    expect(findUndocumented(manifest, {})).toEqual([
      { tag: 'x-a', kind: 'attribute', name: 'size' },
      { tag: 'x-a', kind: 'event', name: 'x-change' },
    ]);
  });

  it('AC-8.CE3 When a name only occurs inside a longer word, Then it does not count as documented', () => {
    expect(findUndocumented(manifest, { 'x-a': 'The `fontsize` and `x-changed` names.' })).toEqual([
      { tag: 'x-a', kind: 'attribute', name: 'size' },
      { tag: 'x-a', kind: 'event', name: 'x-change' },
    ]);
  });

  it('AC-8.CE1 When the tag set is read, Then there is one tag per custom-element declaration', () => {
    expect(declaredTags(manifest)).toEqual(['x-a']);
  });
});
