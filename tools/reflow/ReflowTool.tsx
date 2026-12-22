import { Smartphone } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { ErrorText } from '@/components/ErrorText';
import { IssueGuides } from '@/components/IssueGuides';
import { Loader } from '@/components/Loader';
import { PageScanStatus } from '@/components/PageScanStatus';
import { StatusIcon } from '@/components/StatusIcon';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { VerdictBanner } from '@/components/VerdictBanner';
import { runInFrames } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { useElementOverlay } from '@/utils/page-overlay';
import { needsSiteAccess, requestSiteAccess } from '@/utils/site-access';
import { useHighlightColor } from '@/utils/use-highlight-color';
import { usePageScan } from '@/utils/use-page-scan';
import { collectOverflow, reflowSelector, type RawOverflow } from './collect';
import { guidesFor } from './guides';
import {
  hideReflowView,
  readReflowView,
  reflowFrameAttribute,
  reflowWidth,
  showOverflowLimit,
  showReflowView,
} from './view';
import '@/components/result-list.scss';
import './reflow-tool.scss';

const overlayPortName = 'panoplie-reflow-overlay';

type FrameScan =
  | { status: 'scanning' }
  | { status: 'ready'; data: RawOverflow | null }
  | { status: 'error'; detail: string };

export function ReflowTool({ onRescan }: ToolViewProps) {
  const scan = usePageScan(readReflowView, []);
  const tabId = scan.status === 'ready' ? scan.tabId : null;
  const shown = scan.status === 'ready' && scan.data.shown;
  const host = scan.status === 'ready' ? scan.data.host : null;
  const [frameScan, setFrameScan] = useState<FrameScan>({ status: 'scanning' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const color = useHighlightColor();

  useEffect(() => {
    if (tabId === null || !shown) {
      return;
    }
    runInFrames(tabId, collectOverflow, [reflowSelector, reflowFrameAttribute]).then(
      (results) => {
        setFrameScan({
          status: 'ready',
          data: results.find((result) => result !== null) ?? null,
        });
      },
      (reason: unknown) => setFrameScan({ status: 'error', detail: errorMessage(reason) }),
    );
  }, [tabId, shown]);

  const data = frameScan.status === 'ready' ? frameScan.data : null;

  useEffect(() => {
    if (tabId === null || !shown || color === null || data === null) {
      return;
    }
    if (data.contentWidth > data.viewportWidth) {
      const label = i18n.t('reflow.limit', [String(data.viewportWidth)]);
      runInFrames(tabId, showOverflowLimit, [reflowFrameAttribute, label, color]).catch(
        (reason: unknown) => setError(i18n.t('reflow.limitError', [errorMessage(reason)])),
      );
    }
  }, [tabId, shown, color, data]);
  const elements = useMemo(() => data?.elements ?? [], [data]);
  const boxes = useMemo(
    () =>
      elements.map((element) => ({
        domIndex: element.domIndex,
        label: element.description,
        issue: true,
        selected: element.domIndex === selected,
      })),
    [elements, selected],
  );
  const overlay = useElementOverlay(
    shown ? tabId : null,
    reflowSelector,
    overlayPortName,
    boxes,
    (detail) => i18n.t('reflow.overlayError', [detail]),
    reflowFrameAttribute,
  );

  if (scan.status !== 'ready') {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const number = new Intl.NumberFormat(i18n.t('lang'));

  function toggle(on: boolean): void {
    if (tabId === null || busy) {
      return;
    }
    setBusy(true);
    setError(null);
    const fail = (reason: unknown) => {
      setBusy(false);
      setError(i18n.t('reflow.error', [errorMessage(reason)]));
    };
    const show = () =>
      showReflowView(tabId, i18n.t('reflow.frameTitle', [String(reflowWidth)])).then(
        onRescan,
        fail,
      );
    if (!on) {
      hideReflowView(tabId).then(onRescan, fail);
      return;
    }
    if (!needsSiteAccess || host === null) {
      void show();
      return;
    }
    // The request must start during the click: the browser only shows it for a user action.
    requestSiteAccess(host).then((granted) => {
      if (granted) {
        void show();
      } else {
        setBusy(false);
        setError(i18n.t('reflow.refused', [host]));
      }
    }, fail);
  }

  function select(domIndex: number): void {
    setSelected(domIndex);
    overlay.scrollTo(domIndex);
  }

  return (
    <div className="reflow">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <div className="reflow__settings">
        <div className="switch-group">
          <Switch
            id="reflow-view"
            label={i18n.t('reflow.toggle', [String(reflowWidth)])}
            checked={shown}
            grouped
            onChange={toggle}
          />
          <div className="switch-group__help">
            <p className="switch-group__text">{i18n.t('reflow.help')}</p>
            {needsSiteAccess && <p className="switch-group__text">{i18n.t('reflow.siteAccess')}</p>}
          </div>
        </div>
        {busy && <Loader label={i18n.t('reflow.loading')} />}
        {error !== null && <ErrorText>{error}</ErrorText>}
      </div>
      <div className="reflow__results">
        {!shown && <EmptyState icon={Smartphone} text={i18n.t('reflow.idle')} />}
        {shown && frameScan.status === 'scanning' && <Loader label={i18n.t('reflow.scanning')} />}
        {shown && frameScan.status === 'error' && (
          <ErrorText>{i18n.t('reflow.scanError', [frameScan.detail])}</ErrorText>
        )}
        {shown && frameScan.status === 'ready' && data === null && (
          <p className="reflow__warning">{i18n.t('reflow.blocked')}</p>
        )}
        {data !== null &&
          (data.contentWidth <= data.viewportWidth ? (
            <VerdictBanner
              status="pass"
              title={i18n.t('reflow.pass', [number.format(data.viewportWidth)])}
            />
          ) : (
            <VerdictBanner
              status="fail"
              title={i18n.t('reflow.fail', [
                number.format(data.contentWidth),
                number.format(data.viewportWidth),
              ])}
            >
              <p className="reflow__verdict-text">{i18n.t('reflow.failHelp')}</p>
              <p className="reflow__verdict-text">{i18n.t('reflow.limitHelp')}</p>
            </VerdictBanner>
          ))}
        {overlay.error && <ErrorText>{overlay.error}</ErrorText>}
        {data !== null && elements.length > 0 && (
          <ul className="result-list" aria-label={i18n.t('reflow.listLabel')}>
            {elements.map((element) => (
              <li key={element.domIndex} className="result-list__item">
                <button
                  className={
                    element.domIndex === selected
                      ? 'reflow__button reflow__button--selected'
                      : 'reflow__button'
                  }
                  type="button"
                  onClick={() => select(element.domIndex)}
                >
                  <StatusIcon status="fail" />
                  <span className="reflow__text">
                    <code className="reflow__element">{element.description}</code>
                    <span className="reflow__overflow">
                      {i18n.t('reflow.overflow', [
                        number.format(element.right - data.viewportWidth),
                      ])}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <IssueGuides guides={guidesFor(elements.length > 0 ? ['overflow'] : [])} />
      <p className="reflow__footnote">{i18n.t('reflow.footnote')}</p>
    </div>
  );
}
