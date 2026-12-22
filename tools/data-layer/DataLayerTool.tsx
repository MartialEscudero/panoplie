import { Layers } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { PageAddress } from '@/components/PageAddress';
import { PageScanStatus } from '@/components/PageScanStatus';
import type { JsonView } from '@/components/JsonViewSwitch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { usePageScan } from '@/utils/use-page-scan';
import {
  findHits,
  findTags,
  followPage,
  readConsent,
  readPage,
  summarizeEntry,
  type Consent,
  type EntrySummary,
  type PageData,
} from './analyze';
import { collectDataLayer, type RawDataLayer } from './collect';
import { EntryRow } from './EntryRow';
import { UntrustedView } from './UntrustedView';
import '@/components/result-list.scss';
import './data-layer-tool.scss';

const refreshDelay = 1000;

type View = 'entries' | 'hits' | 'tags';

function entryHint(kind: EntrySummary['kind'], layer: string): string | null {
  const hints = [
    kind === 'command' ? i18n.t('dataLayer.command') : null,
    kind === 'variables' ? i18n.t('dataLayer.variables') : null,
    layer === 'dataLayer' ? null : layer,
  ].filter((hint) => hint !== null);
  return hints.length > 0 ? hints.join(' - ') : null;
}

function choiceText(granted: boolean | null): string {
  if (granted === null) {
    return i18n.t('dataLayer.byRegion');
  }
  return i18n.t(granted ? 'dataLayer.granted' : 'dataLayer.denied');
}

function defaultChoice({ byDefault, updated, granted }: Consent): string | null {
  if (updated === null || byDefault === null || byDefault === granted) {
    return null;
  }
  return i18n.t(byDefault ? 'dataLayer.grantedByDefault' : 'dataLayer.deniedByDefault');
}

interface DataViewProps {
  data: PageData;
  format: JsonView;
  onFormat: (format: JsonView) => void;
}

function EntriesView({ data, format, onFormat }: DataViewProps) {
  if (data.entries.length === 0) {
    return (
      <EmptyState
        icon={Layers}
        text={i18n.t(data.hasLayer ? 'dataLayer.empty' : 'dataLayer.none')}
      />
    );
  }
  return (
    <ol className="result-list" reversed aria-label={i18n.t('dataLayer.entriesLabel')}>
      {data.entries
        .map((entry) => {
          const { kind, title } = summarizeEntry(entry);
          return (
            <EntryRow
              key={`${entry.layer}-${entry.number}`}
              id={`${entry.layer}-${entry.number}`}
              number={entry.number}
              title={title}
              hint={entryHint(kind, entry.layer)}
              value={entry.value}
              format={format}
              onFormat={onFormat}
            />
          );
        })
        .reverse()}
    </ol>
  );
}

function HitsView({ data, format, onFormat }: DataViewProps) {
  const hits = findHits(data.requests);
  return (
    <>
      {data.requestsFull && <p className="data-layer__note">{i18n.t('dataLayer.manyRequests')}</p>}
      {hits.length === 0 ? (
        <EmptyState icon={Layers} text={i18n.t('dataLayer.noHits')} />
      ) : (
        <ol className="result-list" reversed aria-label={i18n.t('dataLayer.hitsLabel')}>
          {hits
            .map((hit, index) => (
              <EntryRow
                key={index}
                id={String(index)}
                number={index + 1}
                title={hit.event ?? i18n.t('dataLayer.batch')}
                hint={hit.measurementId}
                value={hit.content}
                note={hit.event === null ? i18n.t('dataLayer.batchHint') : undefined}
                format={format}
                onFormat={onFormat}
              />
            ))
            .reverse()}
        </ol>
      )}
    </>
  );
}

function TagsView({ data }: DataViewProps) {
  const tags = findTags(data);
  const consent = readConsent(data);
  if (tags.length === 0 && consent.length === 0) {
    return <EmptyState icon={Layers} text={i18n.t('dataLayer.noTags')} />;
  }
  return (
    <>
      {tags.length > 0 && (
        <ul className="result-list" aria-label={i18n.t('dataLayer.tagsLabel')}>
          {tags.map((tag) => (
            <li key={tag.name} className="result-list__item data-layer__tag">
              <span className="data-layer__hint">{tag.name}</span>
              {tag.ids.length > 0 ? (
                tag.ids.map((id) => (
                  <span key={id} className="data-layer__id">
                    {id}
                  </span>
                ))
              ) : (
                <span className="data-layer__missing">{i18n.t('dataLayer.noId')}</span>
              )}
            </li>
          ))}
        </ul>
      )}
      <section className="data-layer__section" aria-labelledby="data-layer-consent">
        <h2 id="data-layer-consent" className="data-layer__title">
          {i18n.t('dataLayer.consent')}
        </h2>
        {consent.length > 0 ? (
          <dl className="result-list">
            {consent.map((state) => {
              const byDefault = defaultChoice(state);
              return (
                <div key={state.type} className="result-list__item data-layer__consent">
                  <dt className="data-layer__type">{state.type}</dt>
                  <dd className="data-layer__choice">
                    {choiceText(state.granted)}
                    {byDefault !== null && <span className="data-layer__hint">{byDefault}</span>}
                  </dd>
                </div>
              );
            })}
          </dl>
        ) : (
          <p className="data-layer__note">{i18n.t('dataLayer.noConsent')}</p>
        )}
      </section>
    </>
  );
}

const views: Record<View, typeof EntriesView> = {
  entries: EntriesView,
  hits: HitsView,
  tags: TagsView,
};

function DataLayerView({ onRescan }: Pick<ToolViewProps, 'onRescan'>) {
  // The variables of the page only exist in its own world.
  const scan = usePageScan(collectDataLayer, [], 'MAIN');
  const [latest, setLatest] = useState<RawDataLayer | null>(null);
  const [left, setLeft] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [view, setView] = useState<View>('entries');
  const [format, setFormat] = useState<JsonView>('tree');
  const raw = latest ?? (scan.status === 'ready' ? scan.data : null);
  const data = useMemo(() => raw && readPage(raw), [raw]);
  const counts = useMemo(
    () => data && { hits: findHits(data.requests).length, tags: findTags(data).length },
    [data],
  );

  useEffect(() => {
    if (scan.status !== 'ready') {
      return;
    }
    const { tabId } = scan;
    let current = scan.data;
    let timer: ReturnType<typeof setTimeout>;
    let active = true;
    const refresh = async () => {
      const next = await runInTab(tabId, collectDataLayer, [], 'MAIN');
      if (!active) {
        return;
      }
      if (next.loadedAt !== current.loadedAt) {
        setLeft(true);
        return;
      }
      const followed = followPage(current, next);
      if (JSON.stringify(followed) !== JSON.stringify(current)) {
        current = followed;
        setLatest(followed);
      }
      schedule();
    };
    const schedule = () => {
      timer = setTimeout(() => {
        refresh().catch((error: unknown) => {
          if (active) {
            // The browser takes back the access to the tab when it opens another site.
            setLeft(true);
            setLiveError(errorMessage(error));
          }
        });
      }, refreshDelay);
    };
    schedule();
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [scan]);

  const ActiveView = views[view];

  return (
    <div className="data-layer">
      <PageScanStatus scan={scan} onRescan={onRescan} left={left} />
      {data !== null && counts !== null && (
        <>
          <PageAddress url={data.url} />
          {liveError !== null && (
            <ErrorText>{i18n.t('dataLayer.liveError', [liveError])}</ErrorText>
          )}
          <div className="data-layer__section">
            <FilterTabs
              name="data-layer-view"
              legend={i18n.t('dataLayer.view')}
              options={[
                { id: 'entries', label: 'dataLayer', count: data.entries.length },
                { id: 'hits', label: 'GA4', count: counts.hits },
                { id: 'tags', label: i18n.t('dataLayer.tags'), count: counts.tags },
              ]}
              value={view}
              onChange={setView}
            />
            <p className="visually-hidden" role="status">
              {i18n.t('dataLayer.entries', [String(data.entries.length)])}
            </p>
            <ActiveView data={data} format={format} onFormat={setFormat} />
          </div>
        </>
      )}
    </div>
  );
}

export function DataLayerTool({ onRescan }: ToolViewProps) {
  return (
    <UntrustedView onRescan={onRescan}>
      <DataLayerView onRescan={onRescan} />
    </UntrustedView>
  );
}
