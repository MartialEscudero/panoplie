import { SearchX } from 'lucide-react';
import { useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { analyzeLandmarks } from './analyze';
import { guidesFor } from './guides';
import { collectLandmarks, landmarkRoles, landmarkSelector } from './collect';
import { landmarkIssueText, pageIssueText, roleName } from './texts';
import '@/components/result-list.scss';
import './landmarks-tool.scss';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';

const overlayPortName = 'panoplie-landmark-overlay';

export function LandmarksTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(collectLandmarks, [landmarkSelector, landmarkRoles]);
  const [highlightAll, setHighlightAll] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const report = useMemo(
    () => (scan.status === 'ready' ? analyzeLandmarks(scan.data) : null),
    [scan],
  );
  const boxes = useMemo(
    () =>
      (report?.landmarks ?? [])
        .filter((item) => item.rendered && (highlightAll || item.domIndex === selected))
        .map((item) => ({
          domIndex: item.domIndex,
          label: item.name
            ? i18n.t('landmarks.boxLabel', [roleName(item.role), item.name])
            : roleName(item.role),
          issue: item.issues.length > 0,
          selected: item.domIndex === selected,
        })),
    [report, highlightAll, selected],
  );
  const overlay = useElementOverlay(
    scan.status === 'ready' ? scan.tabId : null,
    landmarkSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('landmarks.overlayError', [detail]),
  );

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  return (
    <div className="landmarks">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {report && (
        <>
          <div className="landmarks__summary">
            <StatCounters
              counters={[
                {
                  id: 'landmarks',
                  label: i18n.t('landmarks.counters.landmarks'),
                  value: report.landmarks.length,
                  tone: 'neutral',
                },
                {
                  id: 'issues',
                  label: i18n.t('landmarks.counters.issues'),
                  value: report.issueCount,
                  tone: 'warn',
                },
              ]}
            />
            {report.pageIssues.length > 0 && (
              <ul className="result-list">
                {report.pageIssues.map((issue) => (
                  <li
                    key={issue.kind + ('role' in issue ? issue.role : '')}
                    className="result-list__item landmarks__page-issue"
                  >
                    <StatusIcon status="warn" />
                    <span className="landmarks__page-issue-text">
                      {pageIssueText(issue)}
                      {issue.kind === 'outside' && (
                        <span className="landmarks__samples">
                          {issue.samples
                            .map((sample) => i18n.t('common.quoted', [sample]))
                            .join(' ; ')}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {report.landmarks.length === 0 ? (
            <EmptyState icon={SearchX} text={i18n.t('landmarks.none')} />
          ) : (
            <div className="landmarks__results">
              <Switch
                id="landmarks-highlight"
                label={i18n.t('landmarks.highlightAll')}
                checked={highlightAll}
                onChange={setHighlightAll}
              />
              {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
              <ul className="landmarks__list" aria-label={i18n.t('landmarks.listLabel')}>
                {report.landmarks.map((item) => (
                  <li
                    key={item.domIndex}
                    className="landmarks__item"
                    style={{ paddingInlineStart: `${Math.min(item.depth, 5)}rem` }}
                  >
                    <button
                      className={
                        item.domIndex === selected
                          ? 'landmarks__button landmarks__button--selected'
                          : 'landmarks__button'
                      }
                      type="button"
                      disabled={!item.rendered}
                      onClick={() => select(item.domIndex)}
                    >
                      <span className="landmarks__role">{roleName(item.role)}</span>
                      <span className="landmarks__text">
                        <span className="landmarks__name">
                          {item.name || i18n.t('landmarks.unnamed')}
                        </span>
                        <code className="landmarks__tag">{`<${item.tag}>`}</code>
                        {!item.rendered && (
                          <span className="landmarks__note">{i18n.t('landmarks.notRendered')}</span>
                        )}
                        {item.issues.map((issue) => (
                          <span key={issue} className="landmarks__issue">
                            <StatusIcon status="warn" />
                            {landmarkIssueText(issue)}
                          </span>
                        ))}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <IssueGuides
            guides={guidesFor([
              ...report.pageIssues.map((issue) => issue.kind),
              ...report.landmarks.flatMap((item) => item.issues),
            ])}
          />
          <p className="landmarks__footnote">{i18n.t('landmarks.footnote')}</p>
        </>
      )}
    </div>
  );
}
