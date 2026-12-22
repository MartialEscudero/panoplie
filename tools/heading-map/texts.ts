import { i18n } from '@/utils/i18n';
import type { Heading, HeadingIssue, PageIssue } from './analyze';

export function issueText(issue: HeadingIssue): string {
  switch (issue.kind) {
    case 'skip':
      return i18n.t('headingMap.issues.skip', [`h${issue.from}`, `h${issue.to}`]);
    default:
      return i18n.t(`headingMap.issues.${issue.kind}`);
  }
}

export function pageIssueText(issue: PageIssue): string {
  switch (issue.kind) {
    case 'multipleH1':
      return i18n.t('headingMap.issues.multipleH1', [String(issue.count)]);
    default:
      return i18n.t(`headingMap.issues.${issue.kind}`);
  }
}

export function headingName(heading: Heading): string {
  return heading.text === '' ? i18n.t('headingMap.emptyName') : heading.text;
}
