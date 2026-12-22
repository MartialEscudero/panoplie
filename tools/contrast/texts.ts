import { i18n } from '@/utils/i18n';
import type { ContrastGroup } from './analyze';
import { formatRatio } from './color';

export function ratioText(group: Pick<ContrastGroup, 'ratio'>, locale: string): string {
  return group.ratio === null
    ? i18n.t('contrast.audit.unmeasured')
    : i18n.t('contrast.ratio', [formatRatio(group.ratio, locale)]);
}

export function colorsText(group: Pick<ContrastGroup, 'foreground' | 'background'>): string {
  return group.background === null
    ? i18n.t('contrast.audit.textColor', [group.foreground])
    : i18n.t('contrast.audit.colors', [group.foreground, group.background]);
}

export function verdictText(
  group: Pick<ContrastGroup, 'status' | 'required' | 'large'>,
  locale: string,
): string {
  const verdict = i18n.t(`contrast.audit.verdict.${group.status}`, [
    formatRatio(group.required, locale),
  ]);
  return group.large ? `${verdict} - ${i18n.t('contrast.audit.large')}` : verdict;
}
