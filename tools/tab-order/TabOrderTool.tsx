import { SearchX } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Browser } from 'wxt/browser';
import { i18n } from '@/utils/i18n';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { IssueGuides } from '@/components/IssueGuides';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatCounters } from '@/components/StatCounters';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { isSidePanelSupported } from '@/utils/display-mode';
import { errorMessage } from '@/utils/error-message';
import { scrollToElement, useOverlayPorts } from '@/utils/page-overlay';
import { usePageScan } from '@/utils/use-page-scan';
import { useHighlightColor } from '@/utils/use-highlight-color';
import { useStoredValue } from '@/utils/use-stored-value';
import { analyzeTabOrder, type StopIssue, type TabStop } from './analyze';
import { guidesFor } from './guides';
import { collectFocusables, focusableSelector, nativeFocusableSelector } from './collect';
import { DisplayOptionsForm } from './DisplayOptionsForm';
import { defaultDisplayOptions, displayOptions, type DisplayOptions } from './display-options';
import { pathPortName, recordPortName, showTabOrderOverlay, type RecordedFocus } from './overlay';
import './tab-order-tool.scss';

type Mode = 'path' | 'recording' | 'interrupted';

function issueText(issue: StopIssue): string {
  return issue.kind === 'positiveTabindex'
    ? i18n.t('tabOrder.issues.positiveTabindex', [String(issue.value)])
    : i18n.t(`tabOrder.issues.${issue.kind}`);
}

function overlayErrorText(error: unknown): string {
  return i18n.t('tabOrder.overlayError', [errorMessage(error)]);
}

function isRecordedFocus(message: unknown): message is RecordedFocus {
  return (
    typeof message === 'object' &&
    message !== null &&
    typeof (message as RecordedFocus).domIndex === 'number' &&
    typeof (message as RecordedFocus).element === 'string'
  );
}

interface StopListProps {
  stops: TabStop[];
  selected: number | null;
  onSelect: (domIndex: number) => void;
}

// Memoized: a recording re-renders the tool on every focus, while this list stays the same.
const StopList = memo(function StopList({ stops, selected, onSelect }: StopListProps) {
  return (
    <ol className="tab-order__list" aria-label={i18n.t('tabOrder.listLabel')}>
      {stops.map((stop) => (
        <li key={stop.domIndex} className="tab-order__item">
          <button
            className={
              stop.domIndex === selected
                ? 'tab-order__button tab-order__button--selected'
                : 'tab-order__button'
            }
            type="button"
            onClick={() => onSelect(stop.domIndex)}
          >
            <span className="tab-order__order">{stop.order}</span>
            <span className="tab-order__text">
              <span
                className={
                  stop.name === '' ? 'tab-order__name tab-order__name--empty' : 'tab-order__name'
                }
              >
                {stop.name === '' ? i18n.t('tabOrder.emptyName') : stop.name}
              </span>
              <code className="tab-order__element">{stop.element}</code>
              {stop.issues.map((issue) => (
                <span key={issue.kind} className="tab-order__issue">
                  <StatusIcon status="warn" />
                  {issueText(issue)}
                </span>
              ))}
            </span>
          </button>
        </li>
      ))}
    </ol>
  );
});

export function TabOrderTool({ surface, onRescan }: ToolViewProps) {
  const scan = usePageScan(collectFocusables, [focusableSelector, nativeFocusableSelector]);
  const storedOptions = useStoredValue(displayOptions);
  const color = useHighlightColor();
  const options =
    storedOptions.value ?? (storedOptions.error === null ? null : defaultDisplayOptions);
  const [showAll, setShowAll] = useState(true);
  const [selected, setSelected] = useState<number | null>(null);
  const [overlayError, setOverlayError] = useState<string | null>(null);
  const [mode, setMode] = useState<Mode>('path');
  const [recorded, setRecorded] = useState<RecordedFocus[]>([]);
  const [redraws, setRedraws] = useState(0);
  const recordingPort = useRef<Browser.runtime.Port | null>(null);
  const report = useMemo(
    () => (scan.status === 'ready' ? analyzeTabOrder(scan.data) : null),
    [scan],
  );
  const stopsByIndex = useMemo(
    () => new Map(report?.stops.map((stop) => [stop.domIndex, stop])),
    [report],
  );

  useOverlayPorts(pathPortName);
  useOverlayPorts(recordPortName, (port) => {
    if (mode !== 'recording') {
      // A recording stopped before its overlay connected has replaced the path: draw it again.
      port.disconnect();
      setRedraws((count) => count + 1);
      return;
    }
    recordingPort.current = port;
    port.onMessage.addListener((message: unknown) => {
      if (!isRecordedFocus(message)) {
        console.error('Panoplie: unexpected message from the tab order overlay.', message);
        return;
      }
      setRecorded((list) => [...list, message]);
    });
    port.onDisconnect.addListener(() => {
      if (port === recordingPort.current) {
        recordingPort.current = null;
        setMode('interrupted');
      }
    });
  });

  const overlayStops = useMemo(
    () =>
      (report?.stops ?? [])
        .filter((stop) => showAll || stop.domIndex === selected)
        .map((stop) => ({
          domIndex: stop.domIndex,
          order: stop.order,
          issue: stop.issues.length > 0,
          selected: stop.domIndex === selected,
        })),
    [report, showAll, selected],
  );

  const drawPath = useCallback(
    (tabId: number, drawOptions: DisplayOptions, drawColor: string, portName: string | null) =>
      runInTab(tabId, showTabOrderOverlay, [
        focusableSelector,
        overlayStops,
        false,
        drawOptions,
        drawColor,
        portName,
      ]),
    [overlayStops],
  );

  // The calculated path follows the panel state; a recording draws its own path instead.
  useEffect(() => {
    if (scan.status !== 'ready' || !options || color === null || mode !== 'path') {
      return;
    }
    drawPath(scan.tabId, options, color, pathPortName).catch((error: unknown) =>
      setOverlayError(overlayErrorText(error)),
    );
  }, [scan, drawPath, options, color, mode, redraws]);

  // The popup hides part of the page: the path is drawn again without a port, then the popup closes.
  function showOnPage(tabId: number, drawOptions: DisplayOptions, drawColor: string): void {
    drawPath(tabId, drawOptions, drawColor, null).then(
      () => window.close(),
      (error: unknown) => setOverlayError(overlayErrorText(error)),
    );
  }

  const stopRecording = useCallback(() => {
    const port = recordingPort.current;
    recordingPort.current = null;
    port?.disconnect();
    setMode('path');
  }, []);

  const select = useCallback(
    (domIndex: number) => {
      if (scan.status !== 'ready') {
        return;
      }
      stopRecording();
      setOverlayError(null);
      setSelected(domIndex);
      runInTab(scan.tabId, scrollToElement, [focusableSelector, domIndex]).catch((error: unknown) =>
        setOverlayError(overlayErrorText(error)),
      );
    },
    [scan, stopRecording],
  );

  function startRecording(): void {
    if (scan.status !== 'ready' || !options || color === null) {
      return;
    }
    setSelected(null);
    setRecorded([]);
    setOverlayError(null);
    setMode('recording');
    runInTab(scan.tabId, showTabOrderOverlay, [
      focusableSelector,
      [],
      true,
      options,
      color,
      recordPortName,
    ]).catch((error: unknown) => {
      stopRecording();
      setOverlayError(overlayErrorText(error));
    });
  }

  const recordNotice = !isSidePanelSupported()
    ? i18n.t('tabOrder.recordUnavailable')
    : surface === 'popup'
      ? i18n.t('tabOrder.recordNeedsPanel')
      : null;

  return (
    <div className="tab-order">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      {overlayError && <ErrorText>{overlayError}</ErrorText>}
      {storedOptions.error !== null && (
        <ErrorText>
          {i18n.t('tabOrder.options.loadError', [errorMessage(storedOptions.error)])}
        </ErrorText>
      )}
      {report && (
        <>
          <section
            className="tab-order__section tab-order__section--calculated"
            aria-labelledby="tab-order-calculated"
          >
            <div className="tab-order__group">
              <h2 id="tab-order-calculated" className="tab-order__title">
                {i18n.t('tabOrder.calculatedTitle')}
              </h2>
              <div role="status">
                <StatCounters
                  counters={[
                    {
                      id: 'stops',
                      label: i18n.t('tabOrder.counters.stops'),
                      value: report.stops.length,
                      tone: 'neutral',
                    },
                    {
                      id: 'positive',
                      label: i18n.t('tabOrder.counters.positive'),
                      value: report.positiveCount,
                      tone: 'warn',
                    },
                    {
                      id: 'issues',
                      label: i18n.t('tabOrder.counters.issues'),
                      value: report.issueCount,
                      tone: 'warn',
                    },
                  ]}
                />
              </div>
            </div>
            {report.stops.length > 0 ? (
              <div className="tab-order__group">
                <div className="switch-group">
                  <Switch
                    id="tab-order-show-all"
                    label={i18n.t('tabOrder.showAll')}
                    checked={showAll}
                    grouped
                    onChange={(checked) => {
                      stopRecording();
                      setOverlayError(null);
                      setShowAll(checked);
                    }}
                  />
                  {options && <DisplayOptionsForm options={options} />}
                </div>
                {surface === 'popup' && scan.status === 'ready' && options && color !== null && (
                  <div className="tab-order__page-view">
                    <button
                      className="button button--primary"
                      type="button"
                      onClick={() => showOnPage(scan.tabId, options, color)}
                    >
                      {i18n.t('tabOrder.showOnPage')}
                    </button>
                    <p className="tab-order__help">{i18n.t('tabOrder.showOnPageHelp')}</p>
                  </div>
                )}
                <StopList stops={report.stops} selected={selected} onSelect={select} />
              </div>
            ) : (
              <EmptyState icon={SearchX} text={i18n.t('tabOrder.none')} />
            )}
          </section>
          <IssueGuides
            guides={guidesFor(
              report.stops.flatMap((stop) => stop.issues.map((issue) => issue.kind)),
            )}
          />

          <section className="tab-order__section" aria-labelledby="tab-order-recorded">
            <h2 id="tab-order-recorded" className="tab-order__title">
              {i18n.t('tabOrder.recordTitle')}
            </h2>
            {recordNotice !== null ? (
              <p className="tab-order__note">{recordNotice}</p>
            ) : (
              <>
                <p className="tab-order__help">{i18n.t('tabOrder.recordHelp')}</p>
                <button
                  className="button button--primary"
                  type="button"
                  onClick={mode === 'recording' ? stopRecording : startRecording}
                >
                  {mode === 'recording'
                    ? i18n.t('tabOrder.recordStop')
                    : i18n.t('tabOrder.recordStart')}
                </button>
                {mode === 'interrupted' && (
                  <ErrorText>{i18n.t('tabOrder.recordInterrupted')}</ErrorText>
                )}
                <p className="tab-order__count" role="status">
                  {mode === 'recording' || recorded.length > 0
                    ? i18n.t('tabOrder.recordCount', [String(recorded.length)])
                    : ''}
                </p>
                {recorded.length > 0 && (
                  <ol className="tab-order__list" aria-label={i18n.t('tabOrder.recordListLabel')}>
                    {recorded.map((focus, index) => {
                      const stop = stopsByIndex.get(focus.domIndex);
                      return (
                        <li key={index} className="tab-order__item tab-order__item--recorded">
                          <span className="tab-order__order">{index + 1}</span>
                          <span className="tab-order__text">
                            <span className="tab-order__name">
                              {stop ? stop.name || i18n.t('tabOrder.emptyName') : focus.element}
                            </span>
                            {stop ? (
                              <code className="tab-order__element">{stop.element}</code>
                            ) : (
                              <span className="tab-order__issue">
                                <StatusIcon status="warn" />
                                {i18n.t('tabOrder.recordUnknown')}
                              </span>
                            )}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </>
            )}
          </section>

          <p className="tab-order__note">{i18n.t('tabOrder.footnote')}</p>
        </>
      )}
    </div>
  );
}
