import { i18n } from '@/utils/i18n';
import type { AnalyzedImage, ImageIssue } from './analyze';

export function imageIssueText(issue: ImageIssue): string {
  return i18n.t(`imageAlt.issues.${issue}`);
}

export function imageName(image: Pick<AnalyzedImage, 'name' | 'alt'>): string {
  if (image.name !== '') {
    return i18n.t('common.quoted', [image.name]);
  }
  return i18n.t(image.alt === '' ? 'imageAlt.emptyAlt' : 'imageAlt.noName');
}
