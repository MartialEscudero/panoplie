import { Download, Upload } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { exportChoice } from 'shotbrush-core/editor/formats';
import { gridOptions } from '@/tools/ruler/grid';
import { displayOptions } from '@/tools/tab-order/display-options';
import { displayMode } from '@/utils/display-mode';
import { downloadFile } from '@/utils/download';
import { errorMessage } from '@/utils/error-message';
import { i18n, language } from '@/utils/i18n';
import {
  customProfiles,
  favorites,
  highlightColor,
  mapProvider,
  supportCardHidden,
  palette,
  theme,
} from '@/utils/preferences';
import { knownProfiles } from '@/utils/profiles';
import { parseSettings, serializeSettings, type Settings } from '@/utils/settings-file';
import { knownFavorites } from '@/utils/tools';
import { Icon } from './Icon';
import { StatusText, type Status } from './StatusText';
import './settings-transfer.scss';

// A new language remounts the app: the focus and the message of the import would be lost with the old screen.
let announceImport = false;

async function readSettings(): Promise<Settings> {
  const [
    mode,
    themeValue,
    paletteValue,
    languageValue,
    provider,
    favoriteIds,
    profileList,
    cardHidden,
    highlight,
    tabOrder,
    grid,
    captureExport,
  ] = await Promise.all([
    displayMode.getValue(),
    theme.getValue(),
    palette.getValue(),
    language.getValue(),
    mapProvider.getValue(),
    favorites.getValue(),
    customProfiles.getValue(),
    supportCardHidden.getValue(),
    highlightColor.getValue(),
    displayOptions.getValue(),
    gridOptions.getValue(),
    exportChoice.getValue(),
  ]);
  return {
    displayMode: mode,
    theme: themeValue,
    palette: paletteValue,
    language: languageValue,
    mapProvider: provider,
    favorites: knownFavorites(favoriteIds),
    profiles: knownProfiles(profileList),
    supportCardHidden: cardHidden,
    highlightColor: highlight,
    tabOrderDisplay: { dots: tabOrder.dots, path: tabOrder.path, boxes: tabOrder.boxes },
    grid,
    captureExport,
  };
}

async function writeSettings(settings: Partial<Settings>): Promise<void> {
  const writes: Promise<void>[] = [];
  if (settings.displayMode) {
    writes.push(displayMode.setValue(settings.displayMode));
  }
  if (settings.theme) {
    writes.push(theme.setValue(settings.theme));
  }
  if (settings.palette) {
    writes.push(palette.setValue(settings.palette));
  }
  if (settings.mapProvider) {
    writes.push(mapProvider.setValue(settings.mapProvider));
  }
  if (settings.favorites) {
    writes.push(favorites.setValue(settings.favorites));
  }
  if (settings.profiles) {
    writes.push(customProfiles.setValue(settings.profiles));
  }
  if (settings.supportCardHidden !== undefined) {
    writes.push(supportCardHidden.setValue(settings.supportCardHidden));
  }
  if (settings.highlightColor) {
    writes.push(highlightColor.setValue(settings.highlightColor));
  }
  if (settings.tabOrderDisplay) {
    const { dots, path, boxes } = settings.tabOrderDisplay;
    writes.push(displayOptions.setValue({ dots, path, boxes }));
  }
  if (settings.grid) {
    const { columns, gutter, margin, maxWidth } = settings.grid;
    writes.push(gridOptions.setValue({ columns, gutter, margin, maxWidth }));
  }
  if (settings.captureExport) {
    const { format, quality } = settings.captureExport;
    writes.push(exportChoice.setValue({ format, quality }));
  }
  await Promise.all(writes);
  // Written last: a new language remounts the app.
  if (settings.language && settings.language !== (await language.getValue())) {
    announceImport = true;
    await language.setValue(settings.language);
  }
}

export function SettingsTransfer() {
  const fileInput = useRef<HTMLInputElement>(null);
  const importButton = useRef<HTMLButtonElement>(null);
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    if (announceImport) {
      announceImport = false;
      importButton.current?.focus();
      importButton.current?.scrollIntoView({ block: 'center' });
      // Screen readers only announce a text added to a region that is already in the page.
      requestAnimationFrame(() =>
        setStatus({ isError: false, message: i18n.t('settings.transfer.imported') }),
      );
    }
  }, []);

  function exportSettings(): void {
    setStatus(null);
    readSettings().then(
      (settings) => {
        downloadFile(
          serializeSettings(settings),
          'application/json',
          `panoplie-settings-${new Date().toISOString().slice(0, 10)}.json`,
        );
        setStatus({ isError: false, message: i18n.t('settings.transfer.exported') });
      },
      (error: unknown) =>
        setStatus({
          isError: true,
          message: i18n.t('settings.transfer.exportError', [errorMessage(error)]),
        }),
    );
  }

  function importSettings(file: File): void {
    setStatus(null);
    file
      .text()
      .then((text) => writeSettings(parseSettings(text)))
      .then(
        () => setStatus({ isError: false, message: i18n.t('settings.transfer.imported') }),
        (error: unknown) => {
          announceImport = false;
          setStatus({
            isError: true,
            message: i18n.t('settings.transfer.importError', [errorMessage(error)]),
          });
        },
      );
  }

  return (
    <div className="settings-transfer">
      <p className="settings-transfer__help">{i18n.t('settings.transfer.help')}</p>
      <div className="settings-transfer__actions">
        <button className="button" type="button" onClick={exportSettings}>
          <Icon icon={Download} small />
          {i18n.t('settings.transfer.export')}
        </button>
        <button
          ref={importButton}
          className="button"
          type="button"
          onClick={() => fileInput.current?.click()}
        >
          <Icon icon={Upload} small />
          {i18n.t('settings.transfer.import')}
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          hidden
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) {
              importSettings(file);
            }
          }}
        />
      </div>
      <StatusText status={status} />
    </div>
  );
}
