import { ExternalLink } from 'lucide-react';
import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { ErrorText } from './ErrorText';
import { Icon } from './Icon';
import './shortcut-setting.scss';

const commandName =
  browser.runtime.getManifest().manifest_version === 2
    ? '_execute_browser_action'
    : '_execute_action';

// Firefox 137 and later open their shortcut page themselves; it is missing from the Chrome-based types.
const firefoxCommands = browser.commands as
  { openShortcutSettings?: () => Promise<void> } | undefined;

const shortcutPages: Partial<Record<string, string>> = {
  chrome: 'chrome://extensions/shortcuts',
  edge: 'edge://extensions/shortcuts',
};

function openShortcutPage(): Promise<unknown> {
  const page = shortcutPages[import.meta.env.BROWSER];
  if (page !== undefined) {
    return browser.tabs.create({ url: page });
  }
  if (firefoxCommands?.openShortcutSettings !== undefined) {
    return firefoxCommands.openShortcutSettings();
  }
  return Promise.reject(new Error('This browser has no shortcut page Panoplie can open.'));
}

// Chrome joins keys with "+", except on macOS where modifier symbols come with no separator ("⌥⇧P").
function shortcutKeys(shortcut: string): string[] {
  return shortcut.split('+').flatMap((part) => part.trim().match(/[⌃⌥⇧⌘]|[^⌃⌥⇧⌘]+/g) ?? []);
}

const canOpenShortcutPage =
  shortcutPages[import.meta.env.BROWSER] !== undefined ||
  firefoxCommands?.openShortcutSettings !== undefined;

export function ShortcutSetting() {
  const [shortcut, setShortcut] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (browser.commands === undefined) {
      return;
    }
    browser.commands.getAll().then(
      (commands) =>
        setShortcut(commands.find((command) => command.name === commandName)?.shortcut ?? ''),
      (reason: unknown) => setError(i18n.t('settings.shortcut.readError', [errorMessage(reason)])),
    );
  }, []);

  if (browser.commands === undefined) {
    return null;
  }

  function openPage(): void {
    setError(null);
    openShortcutPage().catch((reason: unknown) =>
      setError(i18n.t('settings.shortcut.openError', [errorMessage(reason)])),
    );
  }

  return (
    <section className="shortcut-setting" aria-labelledby="shortcut-setting-title">
      <div className="shortcut-setting__row">
        <h3 id="shortcut-setting-title" className="shortcut-setting__title">
          {i18n.t('settings.shortcut.title')}
        </h3>
        {shortcut === '' ? (
          <p className="shortcut-setting__none">{i18n.t('settings.shortcut.none')}</p>
        ) : (
          shortcut !== null && (
            <kbd className="shortcut-setting__keys">
              {shortcutKeys(shortcut).map((key, index) => (
                <kbd key={index} className="shortcut-setting__key">
                  {key}
                </kbd>
              ))}
            </kbd>
          )
        )}
      </div>
      {canOpenShortcutPage && (
        <button className="button button--small" type="button" onClick={openPage}>
          {i18n.t('settings.shortcut.change')}
          <Icon icon={ExternalLink} small />
          <span className="visually-hidden"> {i18n.t('common.newTab')}</span>
        </button>
      )}
      {error !== null && <ErrorText>{error}</ErrorText>}
    </section>
  );
}
