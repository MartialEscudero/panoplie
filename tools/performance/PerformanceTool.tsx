import { useMemo } from 'react';
import { PageScanStatus } from '@/components/PageScanStatus';
import type { Tone } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import type { ToolViewProps } from '@/components/ToolScreen';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzePerformance, type Rating } from './analyze';
import { collectPerformance } from './collect';
import { formatValue, loadingRows, thresholdText } from './texts';
import './performance-tool.scss';

const tones: Record<Rating, Tone> = { good: 'pass', needsImprovement: 'warn', poor: 'fail' };

export function PerformanceTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectPerformance, []);
  const metrics = useMemo(
    () => (scan.status === 'ready' ? analyzePerformance(scan.data) : []),
    [scan],
  );
  const locale = i18n.t('lang');

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const { lcp, resources } = scan.data;
  const loading = loadingRows(scan.data, locale);

  return (
    <div className="performance">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <div className="performance__section">
        <ul className="performance__metrics" aria-label={i18n.t('performance.metricsLabel')}>
          {metrics.map((metric) => (
            <li key={metric.id} className="performance__metric">
              <span className="performance__name">
                <abbr
                  className="performance__abbr"
                  title={i18n.t(`performance.metrics.${metric.id}.full`)}
                >
                  {i18n.t(`performance.metrics.${metric.id}.short`)}
                </abbr>
                {metric.rating !== null && (
                  <span className="performance__rating">
                    <StatusIcon status={tones[metric.rating]} />
                    {i18n.t(`performance.ratings.${metric.rating}`)}
                  </span>
                )}
              </span>
              <span className="performance__value">{formatValue(metric, locale)}</span>
              <span className="performance__hint">
                {metric.state === 'measured' || metric.state === 'fastInteractions'
                  ? thresholdText(metric, locale)
                  : i18n.t(`performance.states.${metric.state}`)}
              </span>
            </li>
          ))}
        </ul>
        {lcp !== null && lcp.element !== '' && (
          <p className="performance__element">
            <span className="performance__element-label">{i18n.t('performance.lcpElement')}</span>
            <code className="performance__code">{lcp.element}</code>
          </p>
        )}
      </div>
      <section className="performance__section" aria-labelledby="performance-loading">
        <h2 id="performance-loading" className="performance__heading">
          {i18n.t('performance.loading.title')}
        </h2>
        <dl className="performance__loading">
          {loading.map((row) => (
            <div key={row.id} className="performance__row">
              <dt className="performance__label">{i18n.t(`performance.loading.${row.id}`)}</dt>
              <dd className="performance__data">{row.value}</dd>
            </div>
          ))}
        </dl>
        {resources.unknownSizes > 0 && (
          <p className="performance__note">
            {i18n.t('performance.unknownSizes', [String(resources.unknownSizes)])}
          </p>
        )}
      </section>
      <p className="performance__footnote">{i18n.t('performance.footnote')}</p>
    </div>
  );
}
