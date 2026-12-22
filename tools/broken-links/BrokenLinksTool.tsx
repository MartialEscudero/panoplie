import { CircleDashed, Hourglass, SearchX, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Chevron } from '@/components/Chevron';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters, type Tone } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { heldOrigins, withSiteAccess } from '@/utils/site-access';
import { usePageScan } from '@/utils/use-page-scan';
import { groupLinks, originPatterns, uniqueUrls, type LinkGroup, type LinkStatus } from './analyze';
import { checkUrls, type UrlCheck } from './check';
import { collectLinks, linkSelector } from './collect';
import '@/components/result-list.scss';
import './broken-links-tool.scss';

const overlayPortName = 'panoplie-link-overlay';
const timeout = 10000;
const maxUrls = 300;
const chunkSize = 12;
const problems: LinkStatus[] = ['broken', 'error', 'missingTarget'];
const toReview: LinkStatus[] = ['restricted', 'redirect', 'skipped'];
const filters = ['all', 'problems', 'review'] as const;
type Filter = (typeof filters)[number];

const tones: Record<LinkStatus, Tone> = {
  broken: 'fail',
  error: 'fail',
  missingTarget: 'fail',
  restricted: 'warn',
  redirect: 'warn',
  skipped: 'warn',
  ok: 'pass',
  unchecked: 'neutral',
  other: 'neutral',
};

function matches(filter: Filter, status: LinkStatus): boolean {
  if (filter === 'problems') {
    return problems.includes(status);
  }
  return filter === 'review' ? toReview.includes(status) : true;
}

function detailText(group: LinkGroup): string | null {
  if (group.status === 'redirect') {
    return group.finalUrl === null
      ? i18n.t('brokenLinks.detail.hiddenRedirect')
      : i18n.t('brokenLinks.detail.redirect', [group.finalUrl]);
  }
  if (group.status === 'skipped') {
    return i18n.t('brokenLinks.detail.skipped');
  }
  if (group.status === 'error') {
    return i18n.t('brokenLinks.detail.error', [group.error ?? '']);
  }
  return group.code === null ? null : i18n.t('brokenLinks.detail.code', [String(group.code)]);
}

// Links of the page itself read best as a path: the host is the same for all of them.
function shortUrl(url: string, pageOrigin: string): string {
  if (!URL.canParse(url)) {
    return url;
  }
  const parsed = new URL(url);
  if (parsed.origin === pageOrigin) {
    return parsed.pathname + parsed.search;
  }
  return url.replace(/^https?:\/\//, '');
}

function badgeText(group: LinkGroup): string {
  return group.code !== null && (group.status === 'broken' || group.status === 'restricted')
    ? String(group.code)
    : i18n.t(`brokenLinks.status.${group.status}`);
}

interface GroupRowProps {
  group: LinkGroup;
  pageOrigin: string;
  lang: string;
  selected: number | null;
  onSelect: (domIndex: number) => void;
}

function GroupRow({ group, pageOrigin, lang, selected, onSelect }: GroupRowProps) {
  const [open, setOpen] = useState(false);
  const tone = tones[group.status];
  const detail = detailText(group);
  return (
    <li className="broken-links__row">
      <details
        className="broken-links__details"
        onToggle={(event) => setOpen(event.currentTarget.open)}
      >
        <summary className="broken-links__head">
          <Chevron open={open} />
          <StatusIcon
            status={tone}
            icon={group.status === 'unchecked' ? CircleDashed : undefined}
          />
          <span className="broken-links__url">{shortUrl(group.url, pageOrigin)}</span>
          <span className={tone === 'pass' ? 'visually-hidden' : 'broken-links__badge'}>
            {badgeText(group)}
          </span>
        </summary>
        <div className="broken-links__body">
          {detail !== null && <p className="broken-links__detail">{detail}</p>}
          <p className="broken-links__detail">
            {i18n.t('brokenLinks.occurrences', [String(group.items.length)])}
          </p>
          <ul className="broken-links__items">
            {group.items.map((item) => (
              <li key={item.domIndex} className="broken-links__item">
                <button
                  className={
                    item.domIndex === selected
                      ? 'broken-links__link broken-links__link--selected'
                      : 'broken-links__link'
                  }
                  type="button"
                  lang={lang || undefined}
                  disabled={!item.rendered}
                  onClick={() => onSelect(item.domIndex)}
                >
                  {item.text || i18n.t('brokenLinks.noText')}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}

export function BrokenLinksTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectLinks, [linkSelector]);
  const [checks, setChecks] = useState<ReadonlyMap<string, UrlCheck>>(new Map());
  const [running, setRunning] = useState<'internal' | 'external' | null>(null);
  const [checked, setChecked] = useState({ internal: false, external: false });
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const links = useMemo(() => (scan.status === 'ready' ? scan.data.links : []), [scan]);
  const pageOrigin = scan.status === 'ready' ? new URL(scan.data.url).origin : '';
  const allInternal = useMemo(() => uniqueUrls(links, 'internal'), [links]);
  const allExternal = useMemo(() => uniqueUrls(links, 'external'), [links]);
  const internal = useMemo(() => allInternal.slice(0, maxUrls), [allInternal]);
  const external = useMemo(() => allExternal.slice(0, maxUrls), [allExternal]);
  const origins = useMemo(() => originPatterns(external), [external]);
  const [held, setHeld] = useState<string[] | null>(null);
  const groups = useMemo(() => groupLinks(links, checks), [links, checks]);
  const selectedStatus = groups.find((group) =>
    group.items.some((item) => item.domIndex === selected),
  )?.status;
  const boxes = useMemo(
    () =>
      selected === null || selectedStatus === undefined
        ? []
        : [
            {
              domIndex: selected,
              label: i18n.t(`brokenLinks.status.${selectedStatus}`),
              issue: problems.includes(selectedStatus),
              selected: true,
            },
          ],
    [selected, selectedStatus],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    linkSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('brokenLinks.overlayError', [detail]),
  );

  // Access granted before, for example to the media info tool, is not taken back after the check.
  useEffect(() => {
    if (origins.length === 0) {
      return;
    }
    let active = true;
    heldOrigins(origins).then(
      (origins) => active && setHeld(origins),
      (reason: unknown) =>
        active && setError(i18n.t('brokenLinks.checkError', [errorMessage(reason)])),
    );
    return () => {
      active = false;
    };
  }, [origins]);

  // Checked by small batches, so that the progress bar moves and each result shows up at once.
  async function checkInBatches(
    urls: string[],
    check: (batch: string[]) => Promise<UrlCheck[]>,
  ): Promise<void> {
    setProgress({ done: 0, total: urls.length });
    for (let start = 0; start < urls.length; start += chunkSize) {
      const results = await check(urls.slice(start, start + chunkSize));
      setChecks(
        (current) => new Map([...current, ...results.map((item) => [item.url, item] as const)]),
      );
      setProgress({ done: Math.min(start + chunkSize, urls.length), total: urls.length });
    }
  }

  function checkInternal(): void {
    if (scan.status !== 'ready') {
      return;
    }
    const { tabId } = scan;
    setError(null);
    setRunning('internal');
    checkInBatches(internal, (batch) => runInTab(tabId, checkUrls, [batch, timeout]))
      .then(
        () => setChecked((current) => ({ ...current, internal: true })),
        (reason: unknown) => setError(i18n.t('brokenLinks.checkError', [errorMessage(reason)])),
      )
      .finally(() => setRunning(null));
  }

  // The browser only asks for a permission during a click: the request comes before any await.
  function checkExternal(): void {
    setError(null);
    setRunning('external');
    // The access is given back at once: the extension keeps no lasting access to other sites.
    withSiteAccess(origins, held ?? [], () =>
      checkInBatches(external, (batch) => checkUrls(batch, timeout)),
    )
      .then((granted) => {
        if (granted) {
          setChecked((current) => ({ ...current, external: true }));
        } else {
          setError(i18n.t('brokenLinks.refused'));
        }
      })
      .catch((reason: unknown) => {
        setError(i18n.t('brokenLinks.checkError', [errorMessage(reason)]));
      })
      .finally(() => setRunning(null));
  }

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  const count = (statuses: LinkStatus[]) =>
    groups.filter((group) => statuses.includes(group.status)).length;
  const counters = [
    { id: 'problems', tone: 'fail', value: count(problems) },
    { id: 'review', tone: 'warn', value: count(toReview) },
    { id: 'ok', tone: 'pass', value: count(['ok']) },
  ] as const;
  const shown = groups.filter((group) => matches(filter, group.status));
  const unchecked = count(['unchecked']);
  const other = count(['other']);
  const percent = progress.total === 0 ? 0 : Math.round((progress.done / progress.total) * 100);

  return (
    <div className="broken-links">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && (
        <>
          <div className="broken-links__group">
            <StatCounters
              counters={counters.map((counter) => ({
                ...counter,
                label: i18n.t(`brokenLinks.counters.${counter.id}`),
              }))}
            />
            {(unchecked > 0 || other > 0) && (
              <p className="broken-links__note">
                {[
                  unchecked > 0 && i18n.t('brokenLinks.uncheckedCount', [String(unchecked)]),
                  other > 0 && i18n.t('brokenLinks.otherCount', [String(other)]),
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            )}
          </div>

          <div className="broken-links__group">
            <div className="broken-links__actions">
              <button
                className="button button--primary"
                type="button"
                disabled={running !== null || internal.length === 0}
                onClick={checkInternal}
              >
                {i18n.t(
                  checked.internal ? 'brokenLinks.recheckInternal' : 'brokenLinks.checkInternal',
                  [String(internal.length)],
                )}
              </button>
              {external.length > 0 && (
                <>
                  <button
                    className="button"
                    type="button"
                    disabled={running !== null || held === null}
                    aria-describedby="broken-links-external-note"
                    onClick={checkExternal}
                  >
                    {i18n.t(
                      checked.external
                        ? 'brokenLinks.recheckExternal'
                        : 'brokenLinks.checkExternal',
                      [String(external.length)],
                    )}
                  </button>
                  <p id="broken-links-external-note" className="broken-links__note">
                    {i18n.t('brokenLinks.externalNote', [String(origins.length)])}
                  </p>
                </>
              )}
            </div>

            {running !== null && (
              <div className="broken-links__progress">
                <progress
                  className="broken-links__bar"
                  max={progress.total}
                  value={progress.done}
                  aria-labelledby="broken-links-progress"
                />
                <span className="broken-links__percent" aria-hidden="true">
                  {percent} %
                </span>
              </div>
            )}
            <p id="broken-links-progress" className="broken-links__status" role="status">
              {running !== null
                ? i18n.t('brokenLinks.progress', [String(progress.done), String(progress.total)])
                : ''}
            </p>
            {error && <ErrorText>{error}</ErrorText>}
            {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
          </div>

          <div className="broken-links__group">
            <FilterTabs
              name="broken-links-filter"
              legend={i18n.t('brokenLinks.filters.legend')}
              options={filters.map((id) => ({
                id,
                label: i18n.t(`brokenLinks.filters.${id}`),
              }))}
              value={filter}
              onChange={setFilter}
            />

            {shown.length === 0 ? (
              <EmptyState
                icon={
                  filter === 'all'
                    ? SearchX
                    : !checked.internal && !checked.external
                      ? Hourglass
                      : Sparkles
                }
                tone={
                  filter !== 'all' && (checked.internal || checked.external) ? 'pass' : 'neutral'
                }
                text={i18n.t(
                  filter === 'all'
                    ? 'brokenLinks.none'
                    : !checked.internal && !checked.external
                      ? 'brokenLinks.notChecked'
                      : filter === 'review'
                        ? 'brokenLinks.noneToReview'
                        : 'brokenLinks.allGood',
                )}
              />
            ) : (
              <ul className="result-list" aria-label={i18n.t('brokenLinks.listLabel')}>
                {shown.map((group) => (
                  <GroupRow
                    key={group.url}
                    group={group}
                    pageOrigin={pageOrigin}
                    lang={scan.data.lang}
                    selected={selected}
                    onSelect={select}
                  />
                ))}
              </ul>
            )}
            {(allInternal.length > maxUrls || allExternal.length > maxUrls) && (
              <p className="broken-links__note">
                {i18n.t('brokenLinks.truncated', [String(maxUrls)])}
              </p>
            )}
          </div>
          <p className="broken-links__note">{i18n.t('brokenLinks.footnote')}</p>
        </>
      )}
    </div>
  );
}
