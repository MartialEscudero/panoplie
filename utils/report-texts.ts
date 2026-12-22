import { imageDetailRows } from '@/tools/share-preview/texts';
import { i18n } from './i18n';
import type { Report, ShareReport } from './report';

export function labelled(label: string, value: string): string {
  return i18n.t('report.labelled', [label, value]);
}

export function formatDate(report: Report): string {
  return new Intl.DateTimeFormat(report.locale, { dateStyle: 'long', timeStyle: 'short' }).format(
    new Date(report.createdAt),
  );
}

export function imageRows(share: ShareReport, locale: string): [string, string][] {
  const rows: [string, string][] = [];
  if (share.preview.image === null) {
    return rows;
  }
  rows.push([i18n.t('sharePreview.image.address'), share.preview.image]);
  rows.push([
    i18n.t('sharePreview.image.alt'),
    share.preview.imageAlt || i18n.t('sharePreview.image.noAlt'),
  ]);
  const { image } = share;
  if (image.status === 'error') {
    rows.push([
      i18n.t('sharePreview.image.dimensions'),
      i18n.t('sharePreview.image.loadError', [image.error]),
    ]);
  }
  rows.push(...imageDetailRows(image, locale));
  return rows;
}
