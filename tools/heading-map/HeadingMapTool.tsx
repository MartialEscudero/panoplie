import { ChevronDown, ChevronRight, SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { i18n } from '@/utils/i18n';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { Tooltip } from '@/components/Tooltip';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeHeadings, headingTree, type HeadingNode } from './analyze';
import { guidesFor } from './guides';
import { collectHeadings, headingSelector } from './collect';
import { headingName, issueText, pageIssueText } from './texts';
import '@/components/result-list.scss';
import './heading-map-tool.scss';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';

const overlayPortName = 'panoplie-heading-overlay';

interface HeadingBranchProps {
  node: HeadingNode;
  collapsed: ReadonlySet<number>;
  selected: number | null;
  onToggle: (domIndex: number) => void;
  onSelect: (domIndex: number) => void;
}

function HeadingBranch({ node, collapsed, selected, onToggle, onSelect }: HeadingBranchProps) {
  const { heading, children } = node;
  const open = !collapsed.has(heading.domIndex);
  return (
    <li className="heading-map__item">
      <div className="heading-map__row">
        {children.length > 0 ? (
          <Tooltip label={i18n.t('headingMap.toggle', [headingName(heading)])}>
            <button
              className="heading-map__toggle"
              type="button"
              aria-expanded={open}
              aria-label={i18n.t('headingMap.toggle', [headingName(heading)])}
              onClick={() => onToggle(heading.domIndex)}
            >
              <Icon icon={open ? ChevronDown : ChevronRight} small />
            </button>
          </Tooltip>
        ) : (
          <span className="heading-map__toggle-space" />
        )}
        <button
          className={
            heading.domIndex === selected
              ? 'heading-map__button heading-map__button--selected'
              : 'heading-map__button'
          }
          type="button"
          disabled={heading.hidden}
          onClick={() => onSelect(heading.domIndex)}
        >
          <span className="heading-map__level">h{heading.level}</span>
          <span className="heading-map__text">
            <span
              className={
                heading.text === ''
                  ? 'heading-map__name heading-map__name--empty'
                  : 'heading-map__name'
              }
            >
              {headingName(heading)}
            </span>
            {heading.ariaRole && (
              <span className="heading-map__note">{i18n.t('headingMap.ariaRole')}</span>
            )}
            {heading.issues.map((issue) => (
              <span key={issue.kind} className="heading-map__issue">
                <StatusIcon status="warn" />
                {issueText(issue)}
              </span>
            ))}
          </span>
        </button>
      </div>
      {open && children.length > 0 && (
        <ol className="heading-map__children">
          {children.map((child) => (
            <HeadingBranch
              key={child.heading.domIndex}
              node={child}
              collapsed={collapsed}
              selected={selected}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))}
        </ol>
      )}
    </li>
  );
}

export function HeadingMapTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectHeadings, [headingSelector]);
  const [highlightAll, setHighlightAll] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [collapsed, setCollapsed] = useState<ReadonlySet<number>>(new Set());
  const report = useMemo(
    () => (scan.status === 'ready' ? analyzeHeadings(scan.data) : null),
    [scan],
  );
  const tree = useMemo(() => headingTree(report?.headings ?? []), [report]);
  const boxes = useMemo(
    () =>
      (report?.headings ?? [])
        .filter((heading) => !heading.hidden && (highlightAll || heading.domIndex === selected))
        .map((heading) => ({
          domIndex: heading.domIndex,
          label: `h${heading.level}`,
          issue: heading.issues.length > 0,
          selected: heading.domIndex === selected,
        })),
    [report, highlightAll, selected],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    headingSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('headingMap.overlayError', [detail]),
  );

  function toggle(domIndex: number): void {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(domIndex)) {
        next.add(domIndex);
      }
      return next;
    });
  }

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  return (
    <div className="heading-map">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {report && (
        <>
          <div className="heading-map__summary">
            <div role="status" data-tour="result">
              <StatCounters
                counters={[
                  {
                    id: 'headings',
                    label: i18n.t('headingMap.counters.headings'),
                    value: report.headings.length,
                    tone: 'neutral',
                  },
                  {
                    id: 'issues',
                    label: i18n.t('headingMap.counters.issues'),
                    value: report.issueCount,
                    tone: 'warn',
                  },
                ]}
              />
            </div>

            {report.pageIssues.length > 0 && (
              <ul className="result-list">
                {report.pageIssues.map((issue) => (
                  <li key={issue.kind} className="result-list__item heading-map__page-issue">
                    <StatusIcon status="warn" />
                    <span>{pageIssueText(issue)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {report.headings.length > 0 ? (
            <div className="heading-map__results">
              <Switch
                id="heading-map-highlight"
                label={i18n.t('headingMap.highlightAll')}
                checked={highlightAll}
                onChange={setHighlightAll}
              />
              {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
              <ol className="heading-map__list" aria-label={i18n.t('headingMap.listLabel')}>
                {tree.map((node) => (
                  <HeadingBranch
                    key={node.heading.domIndex}
                    node={node}
                    collapsed={collapsed}
                    selected={selected}
                    onToggle={toggle}
                    onSelect={select}
                  />
                ))}
              </ol>
            </div>
          ) : (
            <EmptyState icon={SearchX} text={i18n.t('headingMap.none')} />
          )}
          <IssueGuides
            guides={guidesFor([
              ...report.pageIssues.map((issue) => issue.kind),
              ...report.headings.flatMap((heading) => heading.issues.map((issue) => issue.kind)),
            ])}
          />
          <p className="heading-map__footnote">{i18n.t('headingMap.footnote')}</p>
        </>
      )}
    </div>
  );
}
