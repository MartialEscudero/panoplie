import { i18n } from '@/utils/i18n';

export function sizeText(width: number, height: number): string {
  return i18n.t('targetSize.size', [String(Math.round(width)), String(Math.round(height))]);
}
