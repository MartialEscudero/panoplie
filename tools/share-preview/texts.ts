import { formatBytes } from '@/utils/format-units';
import { i18n } from '@/utils/i18n';
import { sizeText, type Finding } from './share';
import type { ImageState } from './use-image-info';

export function findingText(item: Finding): string {
  switch (item.arity) {
    case 0:
      return i18n.t(`sharePreview.findings.${item.code}`);
    case 1:
      return i18n.t(`sharePreview.findings.${item.code}`, item.values);
    case 2:
      return i18n.t(`sharePreview.findings.${item.code}`, item.values);
  }
}

// Shared by the tool and the report, so that both describe the image the same way.
export function imageDetailRows(image: ImageState, locale: string): [string, string][] {
  if (image.status !== 'ready') {
    return [];
  }
  return [
    [
      i18n.t('sharePreview.image.dimensions'),
      i18n.t('sharePreview.image.pixels', [sizeText(image.width, image.height)]),
    ],
    [
      i18n.t('sharePreview.image.ratio'),
      i18n.t('sharePreview.image.ratioValue', [
        new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(
          image.width / image.height,
        ),
      ]),
    ],
    [
      i18n.t('sharePreview.image.weight'),
      'value' in image.bytes
        ? formatBytes(image.bytes.value, locale)
        : i18n.t('sharePreview.image.weightError', [image.bytes.error]),
    ],
  ];
}
