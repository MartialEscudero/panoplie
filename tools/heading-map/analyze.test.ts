import { describe, expect, it } from 'vitest';
import { analyzeHeadings, headingTree, type HeadingNode } from './analyze';
import type { RawHeading } from './collect';

function heading(level: number, overrides: Partial<RawHeading> = {}): RawHeading {
  return {
    domIndex: 0,
    ariaRole: false,
    level,
    text: `Heading ${level}`,
    hidden: false,
    ...overrides,
  };
}

describe('analyzeHeadings', () => {
  it('accepts a clean outline', () => {
    const report = analyzeHeadings([heading(1), heading(2), heading(3), heading(2)]);
    expect(report.issueCount).toBe(0);
    expect(report.pageIssues).toEqual([]);
  });

  it('flags a skipped level', () => {
    const report = analyzeHeadings([heading(1), heading(2), heading(4)]);
    expect(report.headings[2]?.issues).toEqual([{ kind: 'skip', from: 2, to: 4 }]);
    expect(report.issueCount).toBe(1);
  });

  it('allows going back up several levels', () => {
    const report = analyzeHeadings([heading(1), heading(2), heading(3), heading(4), heading(2)]);
    expect(report.issueCount).toBe(0);
  });

  it('ignores hidden headings when looking for skipped levels', () => {
    const report = analyzeHeadings([heading(1), heading(2, { hidden: true }), heading(2)]);
    expect(report.headings[1]?.issues).toEqual([{ kind: 'hidden' }]);
    expect(report.headings[2]?.issues).toEqual([]);
  });

  it('flags an empty heading', () => {
    const report = analyzeHeadings([heading(1, { text: '' })]);
    expect(report.headings[0]?.issues).toEqual([{ kind: 'empty' }]);
  });

  it('flags a page without a visible h1', () => {
    const report = analyzeHeadings([heading(1, { hidden: true }), heading(2)]);
    expect(report.pageIssues).toEqual([{ kind: 'noH1' }]);
  });

  it('flags several h1 headings', () => {
    const report = analyzeHeadings([heading(1), heading(1)]);
    expect(report.pageIssues).toEqual([{ kind: 'multipleH1', count: 2 }]);
  });
});

describe('headingTree', () => {
  function shape(nodes: HeadingNode[]): unknown[] {
    return nodes.map((node) => [node.heading.level, shape(node.children)]);
  }

  it('nests each heading under the previous higher level', () => {
    const report = analyzeHeadings([heading(1), heading(2), heading(4), heading(3), heading(2)]);
    expect(shape(headingTree(report.headings))).toEqual([
      [
        1,
        [
          [
            2,
            [
              [4, []],
              [3, []],
            ],
          ],
          [2, []],
        ],
      ],
    ]);
  });

  it('keeps headings before the first h1 at the root', () => {
    const report = analyzeHeadings([heading(2), heading(1), heading(2)]);
    expect(shape(headingTree(report.headings))).toEqual([
      [2, []],
      [1, [[2, []]]],
    ]);
  });
});
