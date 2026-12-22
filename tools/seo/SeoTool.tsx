import { Copy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { ErrorText } from '@/components/ErrorText';
import { Icon, statusIcons } from '@/components/Icon';
import { PageAddress } from '@/components/PageAddress';
import { PageValue } from '@/components/PageValue';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import { StatusText, type Status } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { usePageScan } from '@/utils/use-page-scan';
import { errorMessage } from '@/utils/error-message';
import { analyzeSeo, type Check } from './analyze';
import { collectSeo, type PageContent, type RawSeo } from './collect';
import { measureText } from './measure';
import { findingText, otherFindings, seoValue } from './texts';
import './seo-tool.scss';

function contentStats(content: PageContent): { label: string; value: number }[] {
  return [
    { label: i18n.t('seo.content.words'), value: content.words },
    {
      label: i18n.t('seo.content.headings'),
      value: content.headings.reduce((sum, count) => sum + count, 0),
    },
    { label: i18n.t('seo.content.images'), value: content.images },
    { label: i18n.t('seo.content.internalLinks'), value: content.internalLinks },
    { label: i18n.t('seo.content.externalLinks'), value: content.externalLinks },
    { label: i18n.t('seo.content.nofollowLinks'), value: content.nofollowLinks },
  ];
}

function headingLevels(content: PageContent): string {
  return content.headings.map((count, index) => `h${index + 1} : ${count}`).join(' · ');
}

function buildReport(checks: Check[], raw: RawSeo): string {
  const lines = [i18n.t('seo.reportTitle', [raw.url])];
  for (const check of checks) {
    lines.push('', `${i18n.t(`seo.checks.${check.id}`)} : ${i18n.t(`seo.status.${check.status}`)}`);
    const value = seoValue(check, raw);
    if (value) {
      lines.push(value);
    }
    for (const item of otherFindings(check)) {
      lines.push(`- ${findingText(item)}`);
    }
    if (check.id === 'hreflang') {
      for (const link of raw.hreflangs) {
        lines.push(`  ${link.lang} : ${link.href}`);
      }
    }
  }
  lines.push('', i18n.t('seo.content.title'));
  for (const stat of contentStats(raw.content)) {
    lines.push(`- ${stat.label} : ${stat.value}`);
  }
  lines.push(`  ${headingLevels(raw.content)}`);
  return lines.join('\n');
}

export function SeoTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectSeo, []);
  const [copyStatus, setCopyStatus] = useState<Status | null>(null);
  const analysis = useMemo(() => {
    if (scan.status !== 'ready') {
      return null;
    }
    try {
      return { checks: analyzeSeo(scan.data, measureText), error: null };
    } catch (error: unknown) {
      return { checks: null, error: errorMessage(error) };
    }
  }, [scan]);

  function copyReport(checks: Check[], raw: RawSeo): void {
    navigator.clipboard.writeText(buildReport(checks, raw)).then(
      () => setCopyStatus({ isError: false, message: i18n.t('seo.copied') }),
      (error: unknown) =>
        setCopyStatus({
          isError: true,
          message: i18n.t('seo.copyError', [errorMessage(error)]),
        }),
    );
  }

  return (
    <div className="seo-tool">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && analysis?.error && (
        <ErrorText>{i18n.t('seo.analysisError', [analysis.error])}</ErrorText>
      )}
      {scan.status === 'ready' && analysis?.checks && (
        <>
          <div className="seo-tool__summary">
            <PageAddress url={scan.data.url} />
            <StatCounters
              counters={(['fail', 'warn', 'pass'] as const).map((status) => ({
                id: status,
                label: i18n.t(`seo.counters.${status}`),
                value: analysis.checks.filter((item) => item.status === status).length,
                tone: status,
              }))}
            />
          </div>
          <section className="seo-tool__section" aria-labelledby="seo-checks-title">
            <div className="seo-tool__section-header">
              <h2 id="seo-checks-title" className="seo-tool__section-title">
                {i18n.t('seo.checksTitle')}
              </h2>
              <button
                className="button button--small"
                type="button"
                onClick={() => copyReport(analysis.checks, scan.data)}
              >
                <Icon icon={Copy} small />
                {i18n.t('seo.copy')}
              </button>
            </div>
            <StatusText status={copyStatus} />
            <div className="seo-tool__card">
              {analysis.checks.map((check) => {
                const value = seoValue(check, scan.data);
                const hasLinks = check.id === 'hreflang' && scan.data.hreflangs.length > 0;
                const findings = otherFindings(check);
                return (
                  <section
                    key={check.id}
                    className="seo-tool__check"
                    aria-labelledby={`seo-check-${check.id}`}
                  >
                    <div className="seo-tool__check-header">
                      <h3 id={`seo-check-${check.id}`} className="seo-tool__check-title">
                        {i18n.t(`seo.checks.${check.id}`)}
                      </h3>
                      <span className={`seo-tool__badge seo-tool__badge--${check.status}`}>
                        <Icon icon={statusIcons[check.status]} small />
                        <span className={check.status === 'pass' ? 'visually-hidden' : undefined}>
                          {i18n.t(`seo.status.${check.status}`)}
                        </span>
                      </span>
                    </div>
                    {value && <PageValue>{value}</PageValue>}
                    {hasLinks && (
                      <table className="seo-tool__table">
                        <caption className="visually-hidden">
                          {i18n.t('seo.hreflangCaption')}
                        </caption>
                        <thead>
                          <tr>
                            <th scope="col" className="seo-tool__cell seo-tool__cell--head">
                              {i18n.t('seo.hreflangLang')}
                            </th>
                            <th scope="col" className="seo-tool__cell seo-tool__cell--head">
                              {i18n.t('seo.hreflangUrl')}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {scan.data.hreflangs.map((link) => (
                            <tr key={`${link.lang}-${link.href}`}>
                              <th scope="row" className="seo-tool__cell seo-tool__cell--lang">
                                {link.lang}
                              </th>
                              <td className="seo-tool__cell">{link.href}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    {findings.length > 0 && (
                      <ul
                        className={
                          value || hasLinks
                            ? 'seo-tool__findings'
                            : 'seo-tool__findings seo-tool__findings--absent'
                        }
                      >
                        {findings.map((item) => (
                          <li key={`${item.code}-${item.values.join('-')}`}>{findingText(item)}</li>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })}
            </div>
          </section>
          <section className="seo-tool__section" aria-labelledby="seo-content-title">
            <h2 id="seo-content-title" className="seo-tool__section-title">
              {i18n.t('seo.content.title')}
            </h2>
            <div className="seo-tool__card">
              <dl className="seo-tool__stats">
                {contentStats(scan.data.content).map((stat) => (
                  <div key={stat.label} className="seo-tool__stat">
                    <dt className="seo-tool__stat-label">{stat.label}</dt>
                    <dd className="seo-tool__stat-value">{stat.value}</dd>
                  </div>
                ))}
              </dl>
              <dl className="seo-tool__levels" aria-label={i18n.t('seo.content.levels')}>
                {scan.data.content.headings.map((count, index) => (
                  <div key={index} className="seo-tool__level">
                    <dt className="seo-tool__level-label">h{index + 1}</dt>
                    <dd className="seo-tool__level-value">{count}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </section>
          <p className="seo-tool__footnote">{i18n.t('seo.footnote')}</p>
        </>
      )}
    </div>
  );
}
