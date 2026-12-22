import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Chevron } from '@/components/Chevron';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { Loader } from '@/components/Loader';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusIcon } from '@/components/StatusIcon';
import type { ToolViewProps } from '@/components/ToolScreen';
import { Tooltip } from '@/components/Tooltip';
import { VerdictBanner } from '@/components/VerdictBanner';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import { readLocation } from './fetch';
import { isWebPage, loadSiteFiles, type SiteFiles, type SitemapSummary } from './load';
import {
  robotName,
  robotsLines,
  robotsVerdict,
  ruleText,
  sitemapLines,
  sitemapsNote,
  type SiteFilesLine,
} from './texts';
import './site-files-tool.scss';

type Load =
  | { status: 'loading' }
  | { status: 'error'; detail: string }
  | { status: 'ready'; files: SiteFiles; robotsText: string };

const maxLines = 2000;

function OpenLink({ href }: { href: string }) {
  const label = `${i18n.t('siteFiles.openFile', [href])} ${i18n.t('common.newTab')}`;
  return (
    <Tooltip label={label}>
      <a
        className="button button--icon button--quiet button--small site-files__open"
        href={href}
        target="_blank"
        rel="noreferrer"
        aria-label={label}
      >
        <Icon icon={ExternalLink} small />
      </a>
    </Tooltip>
  );
}

function Lines({ lines }: { lines: SiteFilesLine[] }) {
  return (
    <ul className="site-files__lines">
      {lines.map((line) => (
        <li key={line.text} className="site-files__line">
          <StatusIcon status={line.status} />
          <span>{line.text}</span>
        </li>
      ))}
    </ul>
  );
}

function UrlList({ urls }: { urls: string[] }) {
  return (
    <ul className="site-files__children">
      {urls.map((url) => (
        <li key={url}>
          {isWebPage(url) ? (
            <a className="site-files__link" href={url} target="_blank" rel="noreferrer">
              {url}
              <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
            </a>
          ) : (
            url
          )}
        </li>
      ))}
    </ul>
  );
}

function shortName(url: string): string {
  return URL.canParse(url) ? new URL(url).pathname : url;
}

function RobotsTable({ files }: { files: SiteFiles }) {
  return (
    <table className="site-files__table">
      <caption className="site-files__caption">{i18n.t('siteFiles.table.caption')}</caption>
      <thead>
        <tr>
          <th className="site-files__th" scope="col">
            {i18n.t('siteFiles.table.robot')}
          </th>
          <th className="site-files__th" scope="col">
            {i18n.t('siteFiles.table.access')}
          </th>
          <th className="site-files__th" scope="col">
            {i18n.t('siteFiles.table.rule')}
          </th>
        </tr>
      </thead>
      <tbody>
        {files.verdicts.map((verdict) => (
          <tr key={verdict.agent} className="site-files__tr">
            <th className="site-files__robot" scope="row">
              {robotName(verdict.agent)}
            </th>
            <td className="site-files__td">
              <span className="site-files__badge">
                <StatusIcon status={verdict.allowed ? 'pass' : 'fail'} />
                {i18n.t(verdict.allowed ? 'siteFiles.table.allowed' : 'siteFiles.table.blocked')}
              </span>
            </td>
            <td className="site-files__td">
              {verdict.rule ? (
                <code className="site-files__code">{ruleText(verdict.rule)}</code>
              ) : (
                <span className="site-files__muted">{i18n.t('siteFiles.table.noRule')}</span>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function RobotsFile({ files, text }: { files: SiteFiles; text: string }) {
  const [open, setOpen] = useState(false);
  const lines = text.split(/\r\n|\r|\n/);
  const marks = new Map<number, 'pass' | 'fail' | 'warn'>();
  files.unknownLines.forEach((line) => marks.set(line, 'warn'));
  files.verdicts.forEach(
    (verdict) => verdict.rule && marks.set(verdict.rule.line, verdict.rule.allow ? 'pass' : 'fail'),
  );
  return (
    <details className="site-files__file" onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="site-files__summary">
        <Chevron open={open} />
        {i18n.t('siteFiles.robots.content', [String(lines.length)])}
      </summary>
      {open && (
        <ol className="site-files__source">
          {lines.slice(0, maxLines).map((line, index) => {
            const mark = marks.get(index + 1);
            return (
              <li
                key={index}
                className={
                  mark
                    ? `site-files__source-line site-files__source-line--${mark}`
                    : 'site-files__source-line'
                }
              >
                <span className="site-files__source-number">{index + 1}</span>
                <span className="site-files__source-text">{line || ' '}</span>
                {mark && (
                  <span className="site-files__source-tag">
                    {i18n.t(
                      mark === 'warn'
                        ? 'siteFiles.robots.lineUnknown'
                        : 'siteFiles.robots.lineRule',
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {open && lines.length > maxLines && (
        <p className="site-files__note">
          {i18n.t('siteFiles.robots.truncated', [String(maxLines)])}
        </p>
      )}
    </details>
  );
}

function SitemapCard({ sitemap }: { sitemap: SitemapSummary }) {
  const [open, setOpen] = useState(false);
  const readable = sitemap.kind !== null && sitemap.parseError === null;
  return (
    <article className="site-files__sitemap">
      <div className="site-files__card-head">
        <h3 className="site-files__name">{shortName(sitemap.file.url)}</h3>
        {sitemap.kind && (
          <span className="chip">
            {i18n.t(
              sitemap.kind === 'sitemapindex'
                ? 'siteFiles.sitemaps.kindIndex'
                : 'siteFiles.sitemaps.kindUrlset',
            )}
          </span>
        )}
        <OpenLink href={sitemap.file.url} />
      </div>
      {readable ? (
        <dl className="site-files__stats">
          <div className="site-files__stat">
            <dt className="site-files__stat-label">
              {i18n.t(
                sitemap.kind === 'sitemapindex'
                  ? 'siteFiles.sitemaps.statSitemaps'
                  : 'siteFiles.sitemaps.statUrls',
              )}
            </dt>
            <dd className="site-files__stat-value">{sitemap.count}</dd>
          </div>
          {sitemap.kind === 'urlset' && (
            <div className="site-files__stat">
              <dt className="site-files__stat-label">{i18n.t('siteFiles.sitemaps.statPage')}</dt>
              <dd className="site-files__stat-value">
                <span className="site-files__badge">
                  <StatusIcon status={sitemap.listed ? 'pass' : 'warn'} />
                  {i18n.t(
                    sitemap.listed ? 'siteFiles.sitemaps.present' : 'siteFiles.sitemaps.absent',
                  )}
                </span>
              </dd>
            </div>
          )}
        </dl>
      ) : (
        <Lines lines={sitemapLines(sitemap)} />
      )}
      {sitemap.declaredUrl !== null && (
        <p className="site-files__note">
          {i18n.t('siteFiles.sitemaps.copy', [sitemap.declaredUrl])}
        </p>
      )}
      {sitemap.children.length > 0 && (
        <details
          className="site-files__file"
          onToggle={(event) => setOpen(event.currentTarget.open)}
        >
          <summary className="site-files__summary">
            <Chevron open={open} />
            {i18n.t('siteFiles.sitemaps.children', [String(sitemap.children.length)])}
          </summary>
          <UrlList urls={sitemap.children} />
        </details>
      )}
    </article>
  );
}

export function SiteFilesTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(readLocation, []);
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const web = scan.status === 'ready' && isWebPage(scan.data);

  useEffect(() => {
    if (scan.status !== 'ready' || !web) {
      return;
    }
    let active = true;
    loadSiteFiles(scan.tabId, scan.data).then(
      (loaded) => active && setLoad({ status: 'ready', ...loaded }),
      (error: unknown) => active && setLoad({ status: 'error', detail: errorMessage(error) }),
    );
    return () => {
      active = false;
    };
  }, [scan, web]);

  const verdict = load.status === 'ready' ? robotsVerdict(load.files) : null;
  const warnings =
    load.status === 'ready' && load.files.robotsParsed
      ? robotsLines(load.files).filter((line) => line.status === 'warn')
      : [];

  return (
    <div className="site-files">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && !web && (
        <p className="site-files__note">{i18n.t('siteFiles.notWeb')}</p>
      )}
      {web && load.status === 'loading' && (
        <p className="site-files__note" role="status">
          <Loader label={i18n.t('siteFiles.loading')} />
        </p>
      )}
      {load.status === 'error' && <ErrorText>{i18n.t('siteFiles.error', [load.detail])}</ErrorText>}
      {load.status === 'ready' && verdict && (
        <>
          <VerdictBanner status={verdict.status} title={verdict.text}>
            {verdict.detail &&
              (load.files.robotsParsed ? (
                <code className="site-files__code">{verdict.detail}</code>
              ) : (
                <span>{verdict.detail}</span>
              ))}
          </VerdictBanner>

          <section className="site-files__section" aria-labelledby="site-files-robots">
            <div className="site-files__card-head">
              <h2 id="site-files-robots" className="site-files__title">
                robots.txt
              </h2>
              {load.files.robotsFile.code !== null && (
                <span className={load.files.robotsFile.code === 200 ? 'chip' : 'chip chip--warn'}>
                  HTTP {load.files.robotsFile.code}
                </span>
              )}
              <OpenLink href={load.files.robotsFile.url} />
            </div>
            {load.files.robotsParsed && <RobotsTable files={load.files} />}
            {warnings.length > 0 && <Lines lines={warnings} />}
            {load.files.robotsParsed && <RobotsFile files={load.files} text={load.robotsText} />}
          </section>

          <section className="site-files__section" aria-labelledby="site-files-sitemaps">
            <div className="site-files__card-head">
              <h2 id="site-files-sitemaps" className="site-files__title">
                {i18n.t('siteFiles.sitemaps.title')}
              </h2>
            </div>
            <p className="site-files__note">{sitemapsNote(load.files)}</p>
            {load.files.sitemaps.length > 0 && (
              <div className="site-files__card">
                {load.files.sitemaps.map((sitemap) => (
                  <SitemapCard key={sitemap.file.url} sitemap={sitemap} />
                ))}
              </div>
            )}
            {load.files.otherSitemaps.length > 0 && (
              <>
                <p className="site-files__note">{i18n.t('siteFiles.sitemaps.notRead')}</p>
                <UrlList urls={load.files.otherSitemaps} />
              </>
            )}
          </section>
        </>
      )}
    </div>
  );
}
