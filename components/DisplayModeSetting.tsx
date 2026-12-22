import { ExternalLink } from 'lucide-react';
import { useState } from 'react';
import { browser } from 'wxt/browser';
import { i18n } from '@/utils/i18n';
import { displayMode, isSidePanelSupported, type DisplayMode } from '@/utils/display-mode';
import { errorMessage } from '@/utils/error-message';
import { useStoredValue } from '@/utils/use-stored-value';
import { Icon } from './Icon';
import { SegmentedControl } from './SegmentedControl';
import { StatusText, type Status } from './StatusText';
import './display-mode-setting.scss';

function errorStatus(error: unknown): Status {
  const detail = errorMessage(error);
  return { isError: true, message: i18n.t('settings.displayMode.error', [detail]) };
}

export function DisplayModeSetting() {
  const stored = useStoredValue(displayMode);
  const mode = stored.value;
  const [saveStatus, setStatus] = useState<Status | null>(null);
  const status = saveStatus ?? (stored.error === null ? null : errorStatus(stored.error));

  if (!isSidePanelSupported()) {
    return null;
  }

  const options: { value: DisplayMode; label: string }[] = [
    { value: 'popup', label: i18n.t('settings.displayMode.popup') },
    { value: 'sidepanel', label: i18n.t('settings.displayMode.sidepanel') },
  ];

  // Firefox blocks about:preferences, and Edge has no setting for the side of the panel.
  const canOpenPanelPosition = browser.sidePanel !== undefined && !import.meta.env.EDGE;

  function openPanelPosition(): void {
    browser.tabs.create({ url: 'chrome://settings/appearance' }).catch((error: unknown) =>
      setStatus({
        isError: true,
        message: i18n.t('settings.displayMode.positionError', [errorMessage(error)]),
      }),
    );
  }

  function select(value: DisplayMode): void {
    displayMode.setValue(value).then(
      () => setStatus({ isError: false, message: i18n.t('settings.displayMode.saved') }),
      (error: unknown) => setStatus(errorStatus(error)),
    );
  }

  return (
    <div className="display-mode-setting">
      <SegmentedControl
        name="display-mode"
        legend={i18n.t('settings.displayMode.legend')}
        options={options}
        value={mode}
        columns={2}
        onChange={select}
      />
      {canOpenPanelPosition && mode === 'sidepanel' && (
        <button className="button button--small" type="button" onClick={openPanelPosition}>
          {i18n.t('settings.displayMode.position')}
          <Icon icon={ExternalLink} small />
          <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
        </button>
      )}
      <StatusText status={status} />
    </div>
  );
}
