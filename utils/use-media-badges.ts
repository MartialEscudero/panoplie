import { useEffect, useState } from 'react';
import { browser } from 'wxt/browser';
import { errorMessage } from './error-message';
import { i18n } from './i18n';
import { mediaAccess, mediaBadges, type MediaBadge } from './media-badges';
import { useStoredValue } from './use-stored-value';

type BadgeStates = Record<MediaBadge, boolean>;

interface MediaBadges {
  // Null until the choice and the access are both read.
  states: BadgeStates | null;
  filesAllowed: boolean;
  error: string | null;
  change: (changes: Partial<BadgeStates>) => void;
  openExtensionPage: () => void;
}

export function useMediaBadges(): MediaBadges {
  const badges = useStoredValue(mediaBadges);
  const [granted, setGranted] = useState<boolean | null>(null);
  const [filesAllowed, setFilesAllowed] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const check = () => {
      browser.permissions.contains(mediaAccess).then(
        (value) => {
          if (active) {
            setGranted(value);
          }
        },
        (reason: unknown) => {
          if (active) {
            setError(i18n.t('mediaBadge.error', [errorMessage(reason)]));
          }
        },
      );
      browser.extension.isAllowedFileSchemeAccess().then(
        (value) => {
          if (active) {
            setFilesAllowed(value);
          }
        },
        (reason: unknown) => {
          if (active) {
            setError(i18n.t('mediaBadge.error', [errorMessage(reason)]));
          }
        },
      );
    };
    check();
    // The access to local files is given in another tab, and the browser does not announce it.
    window.addEventListener('focus', check);
    browser.permissions.onAdded.addListener(check);
    browser.permissions.onRemoved.addListener(check);
    return () => {
      active = false;
      window.removeEventListener('focus', check);
      browser.permissions.onAdded.removeListener(check);
      browser.permissions.onRemoved.removeListener(check);
    };
  }, []);

  // The choice is saved during the request: the prompt can close the popup before the answer.
  async function save(changes: Partial<BadgeStates>, request: Promise<boolean>): Promise<void> {
    const current = granted ? await mediaBadges.getValue() : { info: false, edit: false };
    const next = { ...current, ...changes };
    await mediaBadges.setValue(next);
    if (!(await request)) {
      await mediaBadges.setValue(current);
      setError(i18n.t('mediaBadge.refused'));
    } else if (!next.info && !next.edit) {
      await browser.permissions.remove(mediaAccess);
    }
  }

  // The browser only asks for a permission during a click: the request must come before any await.
  function change(changes: Partial<BadgeStates>): void {
    setError(null);
    const enables = Object.values(changes).includes(true);
    const request = enables ? browser.permissions.request(mediaAccess) : Promise.resolve(true);
    save(changes, request).catch((reason: unknown) =>
      setError(i18n.t('mediaBadge.error', [errorMessage(reason)])),
    );
  }

  function openExtensionPage(): void {
    const url = `${import.meta.env.BROWSER}://extensions/?id=${browser.runtime.id}`;
    browser.tabs
      .create({ url })
      .catch((reason: unknown) => setError(i18n.t('mediaBadge.error', [errorMessage(reason)])));
  }

  const states =
    granted === null || badges.value === null
      ? null
      : { info: granted && badges.value.info, edit: granted && badges.value.edit };
  const readError =
    badges.error === null ? null : i18n.t('mediaBadge.error', [errorMessage(badges.error)]);

  return { states, filesAllowed, error: error ?? readError, change, openExtensionPage };
}
