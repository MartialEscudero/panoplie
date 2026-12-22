import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { browser, type Browser } from 'wxt/browser';
import { ErrorText } from '@/components/ErrorText';
import { PageScanStatus } from '@/components/PageScanStatus';
import { Switch } from '@/components/Switch';
import type { ToolViewProps } from '@/components/ToolScreen';
import { runInTab } from '@/utils/active-tab';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { announcePageEffects } from '@/utils/page-effects-event';
import { useOverlayPorts } from '@/utils/page-overlay';
import { useHighlightColor } from '@/utils/use-highlight-color';
import { usePageScan } from '@/utils/use-page-scan';
import { useStoredValue } from '@/utils/use-stored-value';
import { defaultGrid, gridOptions, hideGrid, isGridShown, showGrid } from './grid';
import { GridForm } from './GridForm';
import { prepareRuler } from './page';
import './ruler-tool.scss';

const rulerPortName = 'panoplie-ruler';

export function RulerTool({ surface, onRescan }: ToolViewProps) {
  const scan = usePageScan(isGridShown, []);
  const color = useHighlightColor();
  const stored = useStoredValue(gridOptions);
  const options = stored.value ?? (stored.error === null ? null : defaultGrid);
  const [chosen, setChosen] = useState<boolean | null>(null);
  const [measuring, setMeasuring] = useState(false);
  const [rulerError, setRulerError] = useState<string | null>(null);
  const [gridError, setGridError] = useState<string | null>(null);
  const rulerPort = useRef<Browser.runtime.Port | null>(null);
  const tabId = scan.status === 'ready' ? scan.tabId : null;
  const gridShown = chosen ?? (scan.status === 'ready' && scan.data);
  const failGrid = useEffectEvent((error: unknown) =>
    setGridError(i18n.t('ruler.grid.error', [errorMessage(error)])),
  );

  useOverlayPorts(rulerPortName, (port) => {
    rulerPort.current = port;
    setMeasuring(true);
    port.onDisconnect.addListener(() => {
      if (port === rulerPort.current) {
        rulerPort.current = null;
        setMeasuring(false);
      }
    });
  });

  // Drawn again whenever its options or the highlight color change.
  useEffect(() => {
    if (tabId !== null && gridShown && options !== null && color !== null) {
      runInTab(tabId, showGrid, [options, color]).then(() => {
        setGridError(null);
        announcePageEffects();
      }, failGrid);
    }
  }, [tabId, gridShown, options, color]);

  if (tabId === null) {
    return <PageScanStatus scan={scan} onRescan={onRescan} />;
  }
  const pageTab = tabId;

  function stopRuler(): void {
    const port = rulerPort.current;
    rulerPort.current = null;
    port?.disconnect();
    setMeasuring(false);
  }

  async function startRuler(rulerColor: string): Promise<void> {
    await runInTab(pageTab, prepareRuler, [
      {
        color: rulerColor,
        language: i18n.t('lang'),
        texts: {
          help: i18n.t('ruler.measure.help'),
          parent: i18n.t('ruler.measure.parent'),
          close: i18n.t('ruler.measure.close'),
        },
        ...(surface === 'sidepanel' && { portName: rulerPortName }),
      },
    ]);
    await browser.scripting.executeScript({
      target: { tabId: pageTab },
      files: ['/ruler-page.js'],
    });
    // The popup hides a part of the page, and closes at the first click in it anyway.
    if (surface === 'popup') {
      window.close();
    }
  }

  function toggleRuler(): void {
    setRulerError(null);
    if (measuring) {
      stopRuler();
    } else if (color !== null) {
      startRuler(color).catch((error: unknown) =>
        setRulerError(i18n.t('ruler.measure.error', [errorMessage(error)])),
      );
    }
  }

  function toggleGrid(shown: boolean): void {
    setGridError(null);
    setChosen(shown);
    if (!shown) {
      runInTab(pageTab, hideGrid, []).then(announcePageEffects, (error: unknown) => {
        setChosen(true);
        setGridError(i18n.t('ruler.grid.error', [errorMessage(error)]));
      });
    }
  }

  return (
    <div className="ruler">
      <PageScanStatus scan={scan} onRescan={onRescan} />
      <section className="ruler__section" aria-labelledby="ruler-measure">
        <h2 id="ruler-measure" className="ruler__title">
          {i18n.t('ruler.measure.title')}
        </h2>
        <button className="button button--primary" type="button" onClick={toggleRuler}>
          {i18n.t(measuring ? 'ruler.measure.stop' : 'ruler.measure.start')}
        </button>
        <ul className="ruler__help">
          <li>{i18n.t('ruler.measure.blocks')}</li>
          <li>{i18n.t('ruler.measure.free')}</li>
          <li>{i18n.t('ruler.measure.keys')}</li>
        </ul>
        {rulerError !== null && <ErrorText>{rulerError}</ErrorText>}
      </section>
      <section className="ruler__section" aria-labelledby="ruler-grid">
        <h2 id="ruler-grid" className="ruler__title">
          {i18n.t('ruler.grid.title')}
        </h2>
        <div className="switch-group">
          <Switch
            id="ruler-grid-shown"
            label={i18n.t('ruler.grid.show')}
            checked={gridShown}
            grouped
            onChange={toggleGrid}
          />
          {options !== null && <GridForm options={options} />}
        </div>
        {gridError !== null && <ErrorText>{gridError}</ErrorText>}
        {stored.error !== null && (
          <ErrorText>{i18n.t('ruler.grid.loadError', [errorMessage(stored.error)])}</ErrorText>
        )}
        <p className="ruler__note">{i18n.t('ruler.grid.footnote')}</p>
      </section>
    </div>
  );
}
