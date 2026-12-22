import { SearchX, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Chevron } from '@/components/Chevron';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { isEyeDropperSupported } from '@/utils/eye-dropper';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import {
  analyzeContrast,
  contrastStatuses,
  countTexts,
  type ContrastGroup,
  type ContrastStatus,
} from './analyze';
import { guidesFor } from './guides';
import { formatRatio } from './color';
import { collectContrast, textLimit, textSelector } from './collect';
import { Comparator } from './Comparator';
import { colorsText, ratioText, verdictText } from './texts';
import '@/components/result-list.scss';
import './contrast-tool.scss';

const overlayPortName = 'panoplie-contrast-overlay';
const tones: Record<ContrastStatus, 'fail' | 'warn' | 'pass'> = {
  fail: 'fail',
  unknown: 'warn',
  pass: 'pass',
};
const filters = ['all', 'fail', 'unknown'] as const;
type Filter = (typeof filters)[number];

interface GroupListProps {
  groups: ContrastGroup[];
  lang: string;
  locale: string;
  selected: number | null;
  onSelect: (domIndex: number) => void;
  onCompare: (group: ContrastGroup) => void;
}

interface GroupItemProps extends Omit<GroupListProps, 'groups'> {
  group: ContrastGroup;
}

function GroupItem({ group, lang, locale, selected, onSelect, onCompare }: GroupItemProps) {
  const [open, setOpen] = useState(false);
  return (
    <li className="contrast__item">
      <details onToggle={(event) => setOpen(event.currentTarget.open)}>
        <summary className="contrast__head">
          <Chevron open={open} />
          <span
            className="contrast__sample"
            style={{ color: group.foreground, backgroundColor: group.background ?? undefined }}
            aria-hidden="true"
          >
            Aa
          </span>
          <span className="contrast__values">
            <span className="contrast__ratio">{ratioText(group, locale)}</span>
            <span className="contrast__verdict">
              <StatusIcon status={tones[group.status]} />
              {verdictText(group, locale)}
            </span>
            <span className="contrast__details-row">
              <span className="contrast__colors">{colorsText(group)}</span>
              {group.items.length > 1 && (
                <span>{i18n.t('contrast.audit.texts', [String(group.items.length)])}</span>
              )}
            </span>
          </span>
        </summary>
        <div className="contrast__body">
          {group.background !== null && (
            <button className="button button--small" type="button" onClick={() => onCompare(group)}>
              {i18n.t('contrast.audit.compare')}
            </button>
          )}
          <ul className="contrast__items">
            {group.items.map((item) => (
              <li key={item.domIndex} className="contrast__text-item">
                <button
                  className={
                    item.domIndex === selected
                      ? 'contrast__text contrast__text--selected'
                      : 'contrast__text'
                  }
                  type="button"
                  lang={lang || undefined}
                  onClick={() => onSelect(item.domIndex)}
                >
                  {item.text}
                </button>
              </li>
            ))}
          </ul>
        </div>
      </details>
    </li>
  );
}

function GroupList({ groups, ...props }: GroupListProps) {
  return (
    <ul className="result-list">
      {groups.map((group) => (
        <GroupItem key={group.key} group={group} {...props} />
      ))}
    </ul>
  );
}

export function ContrastTool({ surface, onRescan }: ToolViewProps) {
  const scan = usePageScan(collectContrast, [textSelector, textLimit]);
  const [comparator, setComparator] = useState({
    key: 0,
    initial: { foreground: '#1f2430', background: '#f4f1ea' },
  });
  const [filter, setFilter] = useState<Filter>('all');
  const [highlightFailures, setHighlightFailures] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const groups = useMemo(() => (scan.status === 'ready' ? analyzeContrast(scan.data) : []), [scan]);
  const counts = useMemo(() => countTexts(groups), [groups]);
  const shown = groups.filter((group) => filter === 'all' || group.status === filter);
  const locale = document.documentElement.lang;
  const canPick = surface === 'sidepanel' && isEyeDropperSupported;
  const boxes = useMemo(
    () =>
      groups.flatMap((group) =>
        group.items
          .filter(
            (item) => item.domIndex === selected || (highlightFailures && group.status === 'fail'),
          )
          .map((item) => ({
            domIndex: item.domIndex,
            label: group.ratio === null ? '?' : formatRatio(group.ratio, locale),
            issue: group.status !== 'pass',
            selected: item.domIndex === selected,
          })),
      ),
    [groups, highlightFailures, selected, locale],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    textSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('contrast.overlayError', [detail]),
  );

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  function compare(group: ContrastGroup): void {
    setComparator((current) => ({
      key: current.key + 1,
      initial: { foreground: group.foreground, background: group.background ?? '#ffffff' },
    }));
    document.getElementById('comparator-title')?.scrollIntoView({ block: 'start' });
  }

  return (
    <div className="contrast">
      <Comparator key={comparator.key} initial={comparator.initial} canPick={canPick} />
      <section className="contrast__audit" aria-labelledby="contrast-audit-title">
        <div className="contrast__group">
          <h2 id="contrast-audit-title" className="contrast__title">
            {i18n.t('contrast.audit.title')}
          </h2>
          <PageScanStatus scan={scan} onRescan={onRescan} />
          {scan.status === 'ready' && (
            <StatCounters
              counters={contrastStatuses.map((status) => ({
                id: status,
                label: i18n.t(`contrast.audit.counters.${status}`),
                value: counts[status],
                tone: tones[status],
              }))}
            />
          )}
          {scan.status === 'ready' && scan.data.truncated && (
            <p className="contrast__note">
              {i18n.t('contrast.audit.truncated', [String(textLimit)])}
            </p>
          )}
        </div>
        {scan.status === 'ready' && (
          <div className="contrast__group">
            <Switch
              id="contrast-highlight"
              label={i18n.t('contrast.audit.highlightFailures')}
              checked={highlightFailures}
              onChange={setHighlightFailures}
            />
            <FilterTabs
              name="contrast-filter"
              legend={i18n.t('contrast.audit.filters.legend')}
              options={filters.map((id) => ({
                id,
                label: i18n.t(`contrast.audit.filters.${id}`),
              }))}
              value={filter}
              onChange={setFilter}
            />
            {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
            {shown.length === 0 ? (
              <EmptyState
                icon={filter === 'all' ? SearchX : Sparkles}
                tone={filter === 'all' ? 'neutral' : 'pass'}
                text={i18n.t(
                  filter === 'all'
                    ? 'contrast.audit.none'
                    : filter === 'fail'
                      ? 'contrast.audit.noneFailing'
                      : 'contrast.audit.noneToReview',
                )}
              />
            ) : (
              <GroupList
                groups={shown}
                lang={scan.data.lang}
                locale={locale}
                selected={selected}
                onSelect={select}
                onCompare={compare}
              />
            )}
          </div>
        )}
      </section>
      <IssueGuides guides={guidesFor(groups.map((group) => group.status))} />
      {scan.status === 'ready' && (
        <p className="contrast__note">{i18n.t('contrast.audit.footnote')}</p>
      )}
    </div>
  );
}
