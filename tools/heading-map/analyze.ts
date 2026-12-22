import type { RawHeading } from './collect';

export type HeadingIssue =
  { kind: 'skip'; from: number; to: number } | { kind: 'empty' } | { kind: 'hidden' };

export interface Heading extends RawHeading {
  issues: HeadingIssue[];
}

export type PageIssue = { kind: 'noH1' } | { kind: 'multipleH1'; count: number };

export interface HeadingReport {
  headings: Heading[];
  pageIssues: PageIssue[];
  issueCount: number;
}

export function analyzeHeadings(raw: RawHeading[]): HeadingReport {
  let previousLevel: number | null = null;
  const headings = raw.map((heading) => {
    const issues: HeadingIssue[] = [];
    if (heading.hidden) {
      issues.push({ kind: 'hidden' });
    } else {
      if (previousLevel !== null && heading.level > previousLevel + 1) {
        issues.push({ kind: 'skip', from: previousLevel, to: heading.level });
      }
      previousLevel = heading.level;
    }
    if (heading.text === '') {
      issues.push({ kind: 'empty' });
    }
    return { ...heading, issues };
  });

  const h1Count = headings.filter((heading) => !heading.hidden && heading.level === 1).length;
  const pageIssues: PageIssue[] = [];
  if (h1Count === 0) {
    pageIssues.push({ kind: 'noH1' });
  } else if (h1Count > 1) {
    pageIssues.push({ kind: 'multipleH1', count: h1Count });
  }

  const issueCount =
    pageIssues.length + headings.reduce((total, heading) => total + heading.issues.length, 0);
  return { headings, pageIssues, issueCount };
}

export interface HeadingNode {
  heading: Heading;
  children: HeadingNode[];
}

export function headingTree(headings: Heading[]): HeadingNode[] {
  const roots: HeadingNode[] = [];
  const parents: HeadingNode[] = [];
  for (const heading of headings) {
    const node = { heading, children: [] };
    while ((parents.at(-1)?.heading.level ?? 0) >= heading.level) {
      parents.pop();
    }
    (parents.at(-1)?.children ?? roots).push(node);
    parents.push(node);
  }
  return roots;
}
