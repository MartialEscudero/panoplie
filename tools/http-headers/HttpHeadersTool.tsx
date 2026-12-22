import { Copy } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Chevron } from '@/components/Chevron';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { PageAddress } from '@/components/PageAddress';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { StatusText } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { heldOrigins, withSiteAccess } from '@/utils/site-access';
import { usePageScan } from '@/utils/use-page-scan';
import {
  analyzeHeaders,
  analyzeTrace,
  groupIds,
  hostNames,
  hostPatterns,
  isPermanent,
  isRedirect,
  urlVariants,
  type Status,
} from './analyze';
import { fetchPageHeaders, type RawHeaders } from './fetch';
import { findingText } from './texts';
import { canTrace, traceUrl, type Hop, type Trace } from './trace';
import './http-headers-tool.scss';

const timeout = 15000;

function Line({ status, label, text }: { status: Status; label: string | null; text: string }) {
  return (
    <li className="http-headers__line">
      <StatusIcon status={status} />
      <span className="visually-hidden">{i18n.t(`httpHeaders.status.${status}`)} : </span>
      <span className="http-headers__text">
        {label && <code className="http-headers__name">{label}</code>}
        <span>{text}</span>
      </span>
    </li>
  );
}

function hopText(hop: Hop, last: boolean): string {
  if (hop.internal) {
    return i18n.t('httpHeaders.redirects.internal');
  }
  if (isRedirect(hop.status)) {
    return i18n.t(
      isPermanent(hop.status)
        ? 'httpHeaders.redirects.permanent'
        : 'httpHeaders.redirects.temporary',
    );
  }
  return last ? i18n.t('httpHeaders.redirects.final') : '';
}

function TraceCard({ trace, page }: { trace: Trace; page: Trace | null }) {
  const verdict = analyzeTrace(trace, page);
  const last = trace.hops.at(-1);
  return (
    <article className="http-headers__trace">
      <h3 className="http-headers__url">{trace.url}</h3>
      <ul className="http-headers__lines">
        <Line status={verdict.status} label={null} text={findingText(verdict.finding)} />
      </ul>
      {trace.hops.length > 0 && (
        <ol
          className="http-headers__hops"
          aria-label={i18n.t('httpHeaders.redirects.steps', [trace.url])}
        >
          {trace.hops.map((hop, index) => (
            <li key={`${hop.url}-${index}`} className="http-headers__hop">
              <span className="http-headers__code">{hop.internal ? 'HSTS' : hop.status}</span>
              <span className="http-headers__hop-url">{hop.url}</span>
              <span className="http-headers__hop-kind">
                {hopText(hop, index === trace.hops.length - 1)}
              </span>
            </li>
          ))}
          {!trace.complete && last?.location && (
            <li className="http-headers__hop">
              <span className="http-headers__code">?</span>
              <span className="http-headers__hop-url">{last.location}</span>
              <span className="http-headers__hop-kind">
                {i18n.t('httpHeaders.redirects.notFollowed')}
              </span>
            </li>
          )}
        </ol>
      )}
    </article>
  );
}

function Redirects({ pageUrl }: { pageUrl: string }) {
  const variants = useMemo(() => urlVariants(pageUrl), [pageUrl]);
  const origins = useMemo(() => hostPatterns(variants), [variants]);
  const [traces, setTraces] = useState<Trace[]>([]);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [held, setHeld] = useState<string[] | null>(null);

  // Access granted before, for example to the media info tool, is not taken back after the test.
  useEffect(() => {
    let active = true;
    heldOrigins(origins).then(
      (origins) => active && setHeld(origins),
      (reason: unknown) =>
        active && setError(i18n.t('httpHeaders.redirects.error', [errorMessage(reason)])),
    );
    return () => {
      active = false;
    };
  }, [origins]);

  if (!canTrace()) {
    return <p className="http-headers__note">{i18n.t('httpHeaders.redirects.unsupported')}</p>;
  }

  // The browser only asks for a permission during a click: the request comes before any await.
  function run(): void {
    setError(null);
    setRunning(true);
    // The access is given back at once: the extension keeps no lasting access to the site.
    withSiteAccess(origins, held ?? [], async () => {
      const results: Trace[] = [];
      for (const url of variants) {
        results.push(await traceUrl(url, timeout));
        setTraces([...results]);
      }
    })
      .then((granted) => {
        if (!granted) {
          setError(i18n.t('httpHeaders.redirects.refused'));
        }
      })
      .catch((reason: unknown) =>
        setError(i18n.t('httpHeaders.redirects.error', [errorMessage(reason)])),
      )
      .finally(() => setRunning(false));
  }

  const [page, ...others] = traces;
  return (
    <>
      <p className="http-headers__note">{i18n.t('httpHeaders.redirects.intro')}</p>
      <div className="http-headers__actions">
        <button
          className="button button--primary"
          type="button"
          disabled={running || held === null}
          aria-describedby="http-headers-access"
          onClick={run}
        >
          {i18n.t(traces.length > 0 ? 'httpHeaders.redirects.rerun' : 'httpHeaders.redirects.run')}
        </button>
        <p id="http-headers-access" className="http-headers__note">
          {i18n.t('httpHeaders.redirects.access', [hostNames(variants).join(', ')])}
        </p>
      </div>
      <p className="http-headers__status" role="status">
        {running
          ? i18n.t('httpHeaders.redirects.running', [
              String(traces.length),
              String(variants.length),
            ])
          : ''}
      </p>
      {error && <ErrorText>{error}</ErrorText>}
      {page && <TraceCard trace={page} page={null} />}
      {page && others.map((trace) => <TraceCard key={trace.url} trace={trace} page={page} />)}
    </>
  );
}

function AllHeaders({ raw }: { raw: RawHeaders }) {
  const [open, setOpen] = useState(false);
  const [copy, setCopy] = useState<{ isError: boolean; message: string } | null>(null);

  function copyHeaders(): void {
    const text = raw.headers.map(([name, value]) => `${name}: ${value}`).join('\n');
    navigator.clipboard.writeText(text).then(
      () => setCopy({ isError: false, message: i18n.t('httpHeaders.all.copied') }),
      (reason: unknown) =>
        setCopy({
          isError: true,
          message: i18n.t('httpHeaders.all.copyError', [errorMessage(reason)]),
        }),
    );
  }

  return (
    <details onToggle={(event) => setOpen(event.currentTarget.open)}>
      <summary className="http-headers__summary">
        <Chevron open={open} />
        {i18n.t('httpHeaders.all.title', [String(raw.headers.length)])}
      </summary>
      {open && (
        <div className="http-headers__content">
          <button className="button" type="button" onClick={copyHeaders}>
            <Icon icon={Copy} small />
            {i18n.t('httpHeaders.all.copy')}
          </button>
          <StatusText status={copy} />
          <table className="http-headers__table">
            <caption className="visually-hidden">{i18n.t('httpHeaders.all.caption')}</caption>
            <thead>
              <tr>
                <th className="http-headers__th" scope="col">
                  {i18n.t('httpHeaders.all.name')}
                </th>
                <th className="http-headers__th" scope="col">
                  {i18n.t('httpHeaders.all.value')}
                </th>
              </tr>
            </thead>
            <tbody>
              {raw.headers.map(([name, value], index) => (
                <tr key={`${name}-${index}`} className="http-headers__tr">
                  <th className="http-headers__header" scope="row">
                    {name}
                  </th>
                  <td className="http-headers__td">{value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </details>
  );
}

export function HttpHeadersTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(fetchPageHeaders, [timeout]);
  const raw = scan.status === 'ready' ? scan.data : null;
  const checks = useMemo(() => (raw ? analyzeHeaders(raw) : []), [raw]);

  return (
    <div className="http-headers">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && raw === null && (
        <p className="http-headers__note">{i18n.t('httpHeaders.notWeb')}</p>
      )}
      {raw && (
        <>
          <div className="http-headers__section">
            <PageAddress url={raw.url} />
            <StatCounters
              counters={(['fail', 'warn', 'pass'] as const).map((status) => ({
                id: status,
                label: i18n.t(`httpHeaders.counters.${status}`),
                value: checks.filter((check) => check.status === status).length,
                tone: status,
              }))}
            />
          </div>
          {groupIds.map((group) => {
            const lines = checks.filter((check) => check.group === group);
            return (
              lines.length > 0 && (
                <section
                  key={group}
                  className="http-headers__section"
                  aria-labelledby={`http-headers-${group}`}
                >
                  <h2 id={`http-headers-${group}`} className="http-headers__title">
                    {i18n.t(`httpHeaders.groups.${group}`)}
                  </h2>
                  <ul className="http-headers__lines">
                    {lines.map((check) => (
                      <Line
                        key={`${check.header}-${check.finding.code}`}
                        status={check.status}
                        label={check.header}
                        text={findingText(check.finding)}
                      />
                    ))}
                  </ul>
                </section>
              )
            );
          })}
          <section className="http-headers__section" aria-labelledby="http-headers-redirects">
            <h2 id="http-headers-redirects" className="http-headers__title">
              {i18n.t('httpHeaders.redirects.title')}
            </h2>
            <Redirects pageUrl={raw.url} />
          </section>
          {raw.headers.length > 0 && <AllHeaders raw={raw} />}
          <p className="http-headers__note">{i18n.t('httpHeaders.withoutCookies')}</p>
        </>
      )}
    </div>
  );
}
