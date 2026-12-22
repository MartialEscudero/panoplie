import { i18n } from '@/utils/i18n';
import type { LandmarkIssue, PageIssue } from './analyze';
import type { LandmarkRole } from './collect';

export function roleName(role: LandmarkRole): string {
  return i18n.t(`landmarks.roles.${role}`);
}

export function landmarkIssueText(issue: LandmarkIssue): string {
  return i18n.t(`landmarks.issues.${issue}`);
}

export function pageIssueText(issue: PageIssue): string {
  switch (issue.kind) {
    case 'noMain':
      return i18n.t('landmarks.issues.noMain');
    case 'multiple':
      return i18n.t('landmarks.issues.multiple', [String(issue.count), roleName(issue.role)]);
    case 'outside':
      return i18n.t('landmarks.issues.outside', [String(issue.count)]);
  }
}
