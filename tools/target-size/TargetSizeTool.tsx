import { SearchX, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeTargets, countTargets, targetStatuses } from './analyze';
import { guidesFor } from './guides';
import { collectTargets, targetSelector } from './collect';
import { sizeText } from './texts';
import '@/components/result-list.scss';
import './target-size-tool.scss';

const overlayPortName = 'panoplie-target-overlay';
const tones = { fail: 'fail', exempt: 'neutral', pass: 'pass' } as const;
const filters = ['all', 'fail'] as const;
type Filter = (typeof filters)[number];

export function TargetSizeTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectTargets, [targetSelector]);
  const [highlightAll, setHighlightAll] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const targets = useMemo(() => (scan.status === 'ready' ? analyzeTargets(scan.data) : []), [scan]);
  const counts = useMemo(() => countTargets(targets), [targets]);
  const boxes = useMemo(
    () =>
      targets
        .filter((target) =>
          highlightAll ? target.status === 'fail' : target.domIndex === selected,
        )
        .map((target) => ({
          domIndex: target.domIndex,
          label: sizeText(target.width, target.height),
          issue: target.status === 'fail',
          selected: target.domIndex === selected,
        })),
    [targets, highlightAll, selected],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    targetSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('targetSize.overlayError', [detail]),
  );

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  const shown = targets
    .filter((target) => filter === 'all' || target.status === filter)
    .sort((a, b) => targetStatuses.indexOf(a.status) - targetStatuses.indexOf(b.status));

  return (
    <div className="target-size">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && (
        <>
          <StatCounters
            counters={targetStatuses.map((status) => ({
              id: status,
              label: i18n.t(`targetSize.counters.${status}`),
              value: counts[status],
              tone: tones[status],
            }))}
          />
          {targets.length === 0 ? (
            <EmptyState icon={SearchX} text={i18n.t('targetSize.none')} />
          ) : (
            <div className="target-size__results">
              <Switch
                id="target-size-highlight"
                label={i18n.t('targetSize.highlightFailing')}
                checked={highlightAll}
                onChange={setHighlightAll}
              />
              <FilterTabs
                name="target-size-filter"
                legend={i18n.t('targetSize.filters.legend')}
                options={filters.map((id) => ({
                  id,
                  label: i18n.t(`targetSize.filters.${id}`),
                }))}
                value={filter}
                onChange={setFilter}
              />
              {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
              {shown.length === 0 ? (
                <EmptyState icon={Sparkles} tone="pass" text={i18n.t('targetSize.noneFailing')} />
              ) : (
                <ul className="result-list" aria-label={i18n.t('targetSize.listLabel')}>
                  {shown.map((target) => (
                    <li key={target.domIndex} className="result-list__item">
                      <button
                        className={
                          target.domIndex === selected
                            ? 'target-size__button target-size__button--selected'
                            : 'target-size__button'
                        }
                        type="button"
                        onClick={() => select(target.domIndex)}
                      >
                        <StatusIcon status={tones[target.status]} />
                        <span className="target-size__text">
                          <span className="target-size__name">
                            {target.name === ''
                              ? i18n.t('targetSize.noName')
                              : i18n.t('common.quoted', [target.name])}
                          </span>
                          <span
                            className={`target-size__issue target-size__issue--${target.status}`}
                          >
                            {i18n.t(`targetSize.issues.${target.issue}`)}
                          </span>
                          <span className="target-size__meta">{`<${target.tag}>`}</span>
                        </span>
                        <span className="target-size__size">
                          {sizeText(target.width, target.height)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <IssueGuides guides={guidesFor(targets.map((target) => target.issue))} />
          <p className="target-size__footnote">{i18n.t('targetSize.footnote')}</p>
        </>
      )}
    </div>
  );
}
