import { Copy, Pipette, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { browser, type Browser } from 'wxt/browser';
import { ErrorText } from '@/components/ErrorText';
import { Icon } from '@/components/Icon';
import { StatusText, type Status } from '@/components/StatusText';
import type { ToolViewProps } from '@/components/ToolScreen';
import { getActiveTabId, runInTab } from '@/utils/active-tab';
import { reopenView } from '@/utils/display-mode';
import { readableTextColor } from '@/utils/color';
import { errorMessage } from '@/utils/error-message';
import { isEyeDropperSupported, pickScreenColor } from '@/utils/eye-dropper';
import { i18n } from '@/utils/i18n';
import { useOverlayPorts } from '@/utils/page-overlay';
import { useStoredValue } from '@/utils/use-stored-value';
import { colorFormats, isHexColor } from './color';
import { colorHistory, saveColor } from './color-history';
import { knownColors } from './history';
import { isColorPick, pickerPortName, startColorPicker, stopColorPicker } from './picker';
import './color-picker-tool.scss';
import { Tooltip } from '@/components/Tooltip';

function errorStatus(message: string): Status {
  return { isError: true, message };
}

function infoStatus(message: string): Status {
  return { isError: false, message };
}

function pickStatus(hex: string | null, copyError: string | null): Status {
  if (hex === null) {
    return infoStatus(i18n.t('colorPicker.cancelled'));
  }
  return copyError === null
    ? infoStatus(i18n.t('colorPicker.copied', [hex]))
    : errorStatus(i18n.t('colorPicker.copyError', [hex, copyError]));
}

export function ColorPickerTool({ surface }: ToolViewProps) {
  const storedHistory = useStoredValue(colorHistory);
  const history = knownColors(storedHistory.value);
  const [selected, setSelected] = useState<string | null>(null);
  const [pickingTab, setPickingTab] = useState<number | null>(null);
  const [status, setStatus] = useState<Status | null>(null);
  const current = selected ?? history[0] ?? null;
  const usesEyeDropper = surface === 'sidepanel' && isEyeDropperSupported;
  useOverlayPorts(pickerPortName);

  useEffect(() => {
    function onPick(message: unknown, sender: Browser.runtime.MessageSender): void {
      if (sender.id !== browser.runtime.id || !isColorPick(message)) {
        return;
      }
      setPickingTab(null);
      setSelected(message.hex);
      setStatus(pickStatus(message.hex, message.copyError));
    }
    browser.runtime.onMessage.addListener(onPick);
    return () => browser.runtime.onMessage.removeListener(onPick);
  }, []);

  async function pickOnPage(): Promise<void> {
    const [tabId, image] = await Promise.all([
      getActiveTabId(),
      browser.tabs.captureVisibleTab({ format: 'png' }),
    ]);
    setPickingTab(tabId);
    const texts = {
      help: i18n.t('colorPicker.pageHelp'),
      copied: i18n.t('colorPicker.pageCopied'),
      notCopied: i18n.t('colorPicker.pageNotCopied'),
    };
    await runInTab(tabId, startColorPicker, [
      image,
      texts,
      surface === 'sidepanel' ? pickerPortName : null,
    ]).catch((error: unknown) => {
      setPickingTab(null);
      throw error;
    });
    // The popup would hide part of the page: it closes and the background reopens it after the pick.
    if (surface === 'popup') {
      await reopenView.setValue({
        surface: 'popup',
        view: { name: 'tool', toolId: 'colorPicker' },
      });
      window.close();
    }
  }

  async function pickOnScreen(): Promise<void> {
    const hex = await pickScreenColor();
    if (hex === null) {
      setStatus(pickStatus(null, null));
      return;
    }
    if (!isHexColor(hex)) {
      throw new Error(`Unexpected color "${hex}".`);
    }
    setSelected(hex);
    const [saved, copied] = await Promise.allSettled([
      saveColor(hex),
      navigator.clipboard.writeText(hex),
    ]);
    if (saved.status === 'rejected') {
      setStatus(errorStatus(i18n.t('colorPicker.saveError', [errorMessage(saved.reason)])));
    } else {
      setStatus(pickStatus(hex, copied.status === 'rejected' ? errorMessage(copied.reason) : null));
    }
  }

  function pick(): void {
    setStatus(null);
    (usesEyeDropper ? pickOnScreen() : pickOnPage()).catch((error: unknown) =>
      setStatus(errorStatus(i18n.t('colorPicker.pickError', [errorMessage(error)]))),
    );
  }

  function cancel(tabId: number): void {
    runInTab(tabId, stopColorPicker, []).then(
      () => {
        setPickingTab(null);
        setStatus(pickStatus(null, null));
      },
      (error: unknown) =>
        setStatus(errorStatus(i18n.t('colorPicker.pickError', [errorMessage(error)]))),
    );
  }

  function copy(value: string): void {
    navigator.clipboard.writeText(value).then(
      () => setStatus(infoStatus(i18n.t('colorPicker.copied', [value]))),
      (error: unknown) =>
        setStatus(errorStatus(i18n.t('colorPicker.copyFailed', [value, errorMessage(error)]))),
    );
  }

  function clearHistory(): void {
    colorHistory.setValue([]).then(
      () => {
        setSelected(null);
        setStatus(infoStatus(i18n.t('colorPicker.historyCleared')));
      },
      (error: unknown) =>
        setStatus(errorStatus(i18n.t('colorPicker.saveError', [errorMessage(error)]))),
    );
  }

  return (
    <div className="color-picker">
      <section className="color-picker__hero-section" aria-labelledby="color-picker-current">
        <h2 id="color-picker-current" className="visually-hidden">
          {i18n.t('colorPicker.currentTitle')}
        </h2>
        <div
          className={
            current ? 'color-picker__hero' : 'color-picker__hero color-picker__hero--empty'
          }
          style={current ? { backgroundColor: current, color: readableTextColor(current) } : {}}
        >
          {current ? (
            <span className="color-picker__hex">
              <code className="color-picker__hex-value">{current}</code>
              <Tooltip label={i18n.t('colorPicker.copyLabel', [current])}>
                <button
                  className="button button--icon button--quiet button--small color-picker__hero-copy"
                  type="button"
                  aria-label={i18n.t('colorPicker.copyLabel', [current])}
                  onClick={() => copy(current)}
                >
                  <Icon icon={Copy} small />
                </button>
              </Tooltip>
            </span>
          ) : (
            <span className="color-picker__empty">{i18n.t('colorPicker.none')}</span>
          )}
          {pickingTab === null ? (
            <button className="button" type="button" onClick={pick}>
              <Icon icon={Pipette} small />
              {i18n.t('colorPicker.pick')}
            </button>
          ) : (
            <button className="button" type="button" onClick={() => cancel(pickingTab)}>
              <Icon icon={X} small />
              {i18n.t('colorPicker.cancel')}
            </button>
          )}
        </div>
        <p className="color-picker__help">
          {usesEyeDropper ? i18n.t('colorPicker.helpScreen') : i18n.t('colorPicker.helpPage')}
        </p>
        {surface === 'popup' && (
          <p className="color-picker__help">{i18n.t('colorPicker.popupNote')}</p>
        )}
        <StatusText status={status} />
        {current && (
          <ul className="color-picker__formats">
            {colorFormats(current)
              .slice(1)
              .map(({ format, value }) => (
                <li key={format} className="color-picker__format">
                  <span className="color-picker__format-name">{format.toUpperCase()}</span>
                  <code className="color-picker__value">{value}</code>
                  <Tooltip label={i18n.t('colorPicker.copyLabel', [value])}>
                    <button
                      className="button button--icon button--quiet button--small"
                      type="button"
                      aria-label={i18n.t('colorPicker.copyLabel', [value])}
                      onClick={() => copy(value)}
                    >
                      <Icon icon={Copy} small />
                    </button>
                  </Tooltip>
                </li>
              ))}
          </ul>
        )}
      </section>

      {storedHistory.error !== null && (
        <ErrorText>
          {i18n.t('colorPicker.historyLoadError', [errorMessage(storedHistory.error)])}
        </ErrorText>
      )}

      {history.length > 0 && (
        <section className="color-picker__history-section" aria-labelledby="color-picker-history">
          <div className="color-picker__history-header">
            <h2 id="color-picker-history" className="color-picker__title">
              {i18n.t('colorPicker.historyTitle')}
            </h2>
            <button className="button button--small" type="button" onClick={clearHistory}>
              {i18n.t('colorPicker.clearHistory')}
            </button>
          </div>
          <ul className="color-picker__history">
            {history.map((hex) => (
              <li key={hex} className="color-picker__history-item">
                <Tooltip label={hex}>
                  <button
                    className={
                      hex === current
                        ? 'color-picker__history-button color-picker__history-button--current'
                        : 'color-picker__history-button'
                    }
                    type="button"
                    aria-label={hex}
                    aria-pressed={hex === current}
                    style={{ backgroundColor: hex }}
                    onClick={() => {
                      setSelected(hex);
                      setStatus(null);
                    }}
                  />
                </Tooltip>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
