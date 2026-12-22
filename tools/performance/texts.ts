import { formatBytes, formatMilliseconds } from '@/utils/format-units';
import { i18n } from '@/utils/i18n';
import { bufferedInteractionThreshold, thresholds, type Metric } from './analyze';
import type { RawPerformance } from './collect';

export type LoadingId = 'domContentLoaded' | 'load' | 'document' | 'requests' | 'transferred';

export function formatValue(metric: Metric, locale: string): string {
  if (metric.value === null) {
    return metric.state === 'fastInteractions'
      ? i18n.t('performance.under', [formatMilliseconds(bufferedInteractionThreshold, locale)])
      : '-';
  }
  return metric.id === 'cls'
    ? new Intl.NumberFormat(locale, { maximumFractionDigits: 3 }).format(metric.value)
    : formatMilliseconds(metric.value, locale);
}

export function thresholdText(metric: Metric, locale: string): string {
  const [good, poor] = thresholds[metric.id];
  const format = (value: number) =>
    metric.id === 'cls'
      ? new Intl.NumberFormat(locale).format(value)
      : formatMilliseconds(value, locale);
  return i18n.t('performance.thresholds', [format(good), format(poor)]);
}

export function loadingRows(
  raw: Pick<RawPerformance, 'navigation' | 'resources'>,
  locale: string,
): { id: LoadingId; value: string }[] {
  const { navigation, resources } = raw;
  const loading: { id: LoadingId; value: string }[] = [];
  if (navigation !== null) {
    loading.push({
      id: 'domContentLoaded',
      value: formatMilliseconds(navigation.domContentLoaded, locale),
    });
    if (navigation.load > 0) {
      loading.push({ id: 'load', value: formatMilliseconds(navigation.load, locale) });
    }
    if (navigation.transferSize > 0) {
      loading.push({ id: 'document', value: formatBytes(navigation.transferSize, locale) });
    }
  }
  loading.push(
    { id: 'requests', value: new Intl.NumberFormat(locale).format(resources.count) },
    { id: 'transferred', value: formatBytes(resources.transferSize, locale) },
  );
  return loading;
}
