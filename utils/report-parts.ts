import { issueText, pageIssueText } from '@/tools/heading-map/texts';
import { findingText as seoFindingText } from '@/tools/seo/texts';
import { findingText as shareFindingText } from '@/tools/share-preview/texts';
import { i18n } from './i18n';
import type { Report } from './report';
import { auditSections, type AuditLine } from './report-audits';
import { reportSections, type ReportSection } from './report-sections';

export type Status = 'pass' | 'warn' | 'fail';
export type Counts = Record<Status, number>;

export const statuses: Status[] = ['fail', 'warn', 'pass'];

// The lines hold what is counted, and the first problem for the summary.
export interface ReportPart {
  id: ReportSection;
  lines: AuditLine[];
  counts: Counts;
}

export function countStatuses(lines: AuditLine[]): Counts {
  const counts = { fail: 0, warn: 0, pass: 0 };
  for (const { status } of lines) {
    if (status !== null) {
      counts[status] += 1;
    }
  }
  return counts;
}

function seoLines(seo: NonNullable<Report['seo']>): AuditLine[] {
  return seo.checks.flatMap((check) =>
    check.findings.map((finding) => ({
      status: finding.status,
      label: i18n.t(`seo.checks.${check.id}`),
      text: seoFindingText(finding),
    })),
  );
}

function headingLines({ pageIssues, headings }: NonNullable<Report['headingMap']>): AuditLine[] {
  return [
    ...pageIssues.map((issue) => pageIssueText(issue)),
    ...headings.flatMap((heading) => heading.issues.map(issueText)),
  ].map((text) => ({ status: 'warn', text }));
}

function jsonLdLines(blocks: NonNullable<Report['jsonLd']>): AuditLine[] {
  return blocks.map((block, index) => ({
    status: block.error === null ? 'pass' : 'fail',
    label: i18n.t('jsonLd.block', [String(index + 1)]),
    text: block.error === null ? block.types.join(', ') : i18n.t('jsonLd.invalid', [block.error]),
  }));
}

export function shareLines(share: NonNullable<Report['sharePreview']>): AuditLine[] {
  return share.findings.map((finding) => ({
    status: finding.status,
    text: shareFindingText(finding),
  }));
}

export function reportParts(report: Report): ReportPart[] {
  const { seo, jsonLd, sharePreview, headingMap } = report;
  const parts: Omit<ReportPart, 'counts'>[] = auditSections(report).map((section) => ({
    id: section.id,
    lines: section.blocks.flatMap((block) => block.lines),
  }));
  if (seo) {
    parts.push({ id: 'seo', lines: seoLines(seo) });
  }
  if (jsonLd) {
    parts.push({ id: 'jsonLd', lines: jsonLdLines(jsonLd) });
  }
  if (sharePreview) {
    parts.push({ id: 'sharePreview', lines: shareLines(sharePreview) });
  }
  if (headingMap) {
    parts.push({ id: 'headingMap', lines: headingLines(headingMap) });
  }
  return parts
    .sort((a, b) => reportSections.indexOf(a.id) - reportSections.indexOf(b.id))
    .map((part) => ({ ...part, counts: countStatuses(part.lines) }));
}

export function priorityParts(parts: ReportPart[]): ReportPart[] {
  return parts.filter((part) => part.counts.fail > 0).sort((a, b) => b.counts.fail - a.counts.fail);
}

const ranks: Record<Status, number> = { fail: 0, warn: 1, pass: 2 };

export function problemsFirst(lines: AuditLine[]): AuditLine[] {
  return [...lines].sort((a, b) => ranks[a.status ?? 'pass'] - ranks[b.status ?? 'pass']);
}
