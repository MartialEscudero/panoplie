import { SearchX, Sparkles } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { FilterTabs } from '@/components/FilterTabs';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { PageValue } from '@/components/PageValue';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeFields, countFields, failingIssues, fieldStatuses } from './analyze';
import { guidesFor } from './guides';
import { collectFields, fieldSelector } from './collect';
import { fieldKind } from './texts';
import '@/components/result-list.scss';
import './forms-tool.scss';

const overlayPortName = 'panoplie-forms-overlay';
const filters = ['all', 'fail', 'warn'] as const;
type Filter = (typeof filters)[number];

export function FormsTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectFields, [fieldSelector]);
  const [highlightAll, setHighlightAll] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [selected, setSelected] = useState<number | null>(null);
  const fields = useMemo(() => (scan.status === 'ready' ? analyzeFields(scan.data) : []), [scan]);
  const counts = useMemo(() => countFields(fields), [fields]);
  const boxes = useMemo(
    () =>
      fields
        .filter((field) => (highlightAll && field.status !== 'pass') || field.domIndex === selected)
        .map((field) => ({
          domIndex: field.domIndex,
          label: field.name || i18n.t('forms.noName'),
          issue: field.status !== 'pass',
          selected: field.domIndex === selected,
        })),
    [fields, highlightAll, selected],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    fieldSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('forms.overlayError', [detail]),
  );

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  const shown = fields
    .filter((field) => filter === 'all' || field.status === filter)
    .sort((a, b) => fieldStatuses.indexOf(a.status) - fieldStatuses.indexOf(b.status));

  return (
    <div className="forms">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {scan.status === 'ready' && (
        <>
          <StatCounters
            counters={fieldStatuses.map((status) => ({
              id: status,
              label: i18n.t(`forms.counters.${status}`),
              value: counts[status],
              tone: status,
            }))}
          />
          {fields.length === 0 ? (
            <EmptyState icon={SearchX} text={i18n.t('forms.none')} />
          ) : (
            <div className="forms__results">
              <Switch
                id="forms-highlight"
                label={i18n.t('forms.highlightIssues')}
                checked={highlightAll}
                onChange={setHighlightAll}
              />
              <FilterTabs
                name="forms-filter"
                legend={i18n.t('forms.filters.legend')}
                options={filters.map((id) => ({
                  id,
                  label: i18n.t(`forms.filters.${id}`),
                }))}
                value={filter}
                onChange={setFilter}
              />
              {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
              {shown.length === 0 ? (
                <EmptyState
                  icon={Sparkles}
                  tone="pass"
                  text={i18n.t(filter === 'fail' ? 'forms.noneFailing' : 'forms.noneToReview')}
                />
              ) : (
                <ul className="result-list" aria-label={i18n.t('forms.listLabel')}>
                  {shown.map((field) => (
                    <li key={field.domIndex} className="result-list__item">
                      <button
                        className={
                          field.domIndex === selected
                            ? 'forms__button forms__button--selected'
                            : 'forms__button'
                        }
                        type="button"
                        onClick={() => select(field.domIndex)}
                      >
                        <PageValue
                          absent={field.name === ''}
                          selected={field.domIndex === selected}
                        >
                          {field.name || i18n.t('forms.noName')}
                        </PageValue>
                        {field.issues.length === 0 ? (
                          <span className="forms__issue forms__issue--pass">
                            <StatusIcon status="pass" />
                            {i18n.t('forms.issues.ok')}
                          </span>
                        ) : (
                          field.issues.map((issue) => (
                            <span key={issue} className="forms__issue">
                              <StatusIcon status={failingIssues.has(issue) ? 'fail' : 'warn'} />
                              {i18n.t(`forms.issues.${issue}`)}
                            </span>
                          ))
                        )}
                        <span className="forms__meta">
                          {fieldKind(field)}
                          {field.autocomplete ? ` autocomplete="${field.autocomplete}"` : ''}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
          <IssueGuides guides={guidesFor(fields.flatMap((field) => field.issues))} />
          <p className="forms__footnote">{i18n.t('forms.footnote')}</p>
        </>
      )}
    </div>
  );
}
