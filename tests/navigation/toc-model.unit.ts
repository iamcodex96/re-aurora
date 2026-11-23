import { describe, expect, it } from 'vitest';
import {
  activationLine,
  activeHeadingIndex,
  buildTocTree,
  headingLevel,
  tocLabel,
  type TocNode,
} from '../../src/components/navigation/au-toc/internal/toc-model';

describe('Given activationLine', () => {
  it('AC-5.TCU1 When the margin is valid, Then the line is root top + height + the bottom margin', () => {
    expect(activationLine('0px 0px -50% 0px', 0, 800)).toBe(400);
    expect(activationLine('-64px 0px -60% 0px', 0, 1000)).toBe(400);
    expect(activationLine('10px', 0, 500)).toBe(510);
    expect(activationLine('0px 20px', 100, 500)).toBe(600);
    expect(activationLine('0px 0px -100px', 0, 800)).toBe(700);
  });

  it('AC-5.TCU1 When the margin is invalid, Then it is null', () => {
    expect(activationLine('bogus', 0, 800)).toBeNull();
    expect(activationLine('1em', 0, 800)).toBeNull();
    expect(activationLine('', 0, 800)).toBeNull();
  });
});

describe('Given activeHeadingIndex', () => {
  const base = { viewportBottom: 800, atEnd: false };

  it('AC-5.TCU2 When the document is not at its end, Then it is the last heading at or above the line', () => {
    expect(activeHeadingIndex({ ...base, tops: [100, 500, 900], line: 400 })).toBe(0);
    expect(activeHeadingIndex({ ...base, tops: [100, 500, 900], line: 50 })).toBe(-1);
    expect(activeHeadingIndex({ ...base, tops: [100, 500, 900], line: 950 })).toBe(2);
    expect(activeHeadingIndex({ ...base, tops: [100, 500, 900], line: 500 })).toBe(1);
  });

  it('AC-5.TCU2 When the document is at its end, Then it is the last heading above the viewport bottom', () => {
    const tops = [-300, 100, 700];
    expect(activeHeadingIndex({ ...base, tops, line: 400 })).toBe(1);
    expect(activeHeadingIndex({ ...base, tops, line: 400, atEnd: true })).toBe(2);
    expect(activeHeadingIndex({ ...base, tops: [-900, -500, -100], line: 400, atEnd: true })).toBe(
      2,
    );
  });

  it('AC-5.TCU2 When at the end but no heading has entered, Then the line rule applies, then none', () => {
    expect(activeHeadingIndex({ ...base, tops: [900, 1000], line: 400, atEnd: true })).toBe(-1);
    expect(activeHeadingIndex({ ...base, tops: [], line: 400 })).toBe(-1);
  });
});

/** The shape of a tree as `id(children)` text, for readable assertions. */
const shape = (nodes: TocNode[]): string =>
  nodes
    .map((node) => (node.children.length ? `${node.id}(${shape(node.children)})` : node.id))
    .join(', ');

describe('Given buildTocTree', () => {
  const entries = (levels: number[]) =>
    levels.map((level, index) => ({
      id: String.fromCharCode(65 + index),
      level,
      label: `Label ${String.fromCharCode(65 + index)}`,
    }));

  it('AC-5.TCU3 When levels are 2, 3, 3, 2, 4, 2, Then the tree is A(B, C), D(E), F', () => {
    expect(shape(buildTocTree(entries([2, 3, 3, 2, 4, 2])))).toBe('A(B, C), D(E), F');
  });

  it('AC-5.TCU3 When the first level is deeper than a later one, Then the later one is top-level', () => {
    const tree = buildTocTree([
      { id: 'X', level: 3, label: 'x' },
      { id: 'Y', level: 2, label: 'y' },
      { id: 'Z', level: 3, label: 'z' },
    ]);
    expect(shape(tree)).toBe('X, Y(Z)');
  });

  it('AC-5.TCU3 Then ids and labels are preserved in order', () => {
    const tree = buildTocTree(entries([2, 3]));
    expect(tree[0]).toMatchObject({ id: 'A', level: 2, label: 'Label A' });
    expect(tree[0]?.children[0]).toMatchObject({ id: 'B', level: 3, label: 'Label B' });
    expect(buildTocTree([])).toEqual([]);
  });
});

describe('Given headingLevel and tocLabel', () => {
  it('AC-5.TCU4 headingLevel reads aria-level for role heading, else the tag, else 2', () => {
    expect(headingLevel('H3', null, null)).toBe(3);
    expect(headingLevel('DIV', 'heading', '4')).toBe(4);
    expect(headingLevel('DIV', 'heading', 'x')).toBe(2);
    expect(headingLevel('P', null, null)).toBe(2);
  });

  it('AC-5.TCU4 tocLabel collapses whitespace, prefers a non-blank override, and is null when blank', () => {
    expect(tocLabel('  Hello \n  world ', null)).toBe('Hello world');
    expect(tocLabel('x', ' Custom ')).toBe('Custom');
    expect(tocLabel('x', '  ')).toBe('x');
    expect(tocLabel('  ', null)).toBeNull();
  });
});
