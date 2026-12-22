import { PanelRight, PictureInPicture2 } from 'lucide-react';
import { browser } from 'wxt/browser';
import {
  applyDisplayMode,
  displayMode,
  firefoxSidebarAction,
  isSidePanelSupported,
  reopenView,
  toolbarAction,
  type PopupRequest,
  type Surface,
  type View,
} from '@/utils/display-mode';
import { errorMessage } from '@/utils/error-message';
import { i18n } from '@/utils/i18n';
import { Icon } from './Icon';
import { Tooltip } from './Tooltip';

interface DisplayModeSwitchProps {
  surface: Surface;
  windowId: number;
  view: View;
  onStatus: (message: string, isError: boolean) => void;
}

export function DisplayModeSwitch({ surface, windowId, view, onStatus }: DisplayModeSwitchProps) {
  if (!isSidePanelSupported()) {
    return null;
  }

  function reportError(error: unknown): void {
    onStatus(i18n.t('displaySwitch.error', [errorMessage(error)]), true);
  }

  function openSidePanel(id: number): void {
    // The panel only opens from the click's user gesture, so it is opened before any await.
    const opening = firefoxSidebarAction
      ? firefoxSidebarAction.open()
      : browser.sidePanel.open({ windowId: id });
    Promise.all([
      opening,
      reopenView.setValue({ surface: 'sidepanel', view }),
      displayMode.setValue('sidepanel'),
    ]).then(() => window.close(), reportError);
  }

  function openPopup(id: number): void {
    const saving = Promise.all([
      reopenView.setValue({ surface: 'popup', view }),
      displayMode.setValue('popup'),
      applyDisplayMode('popup'),
    ]);
    // Firefox opens the popup and closes the sidebar only during the click's user gesture.
    if (firefoxSidebarAction) {
      Promise.all([saving, toolbarAction.openPopup(), firefoxSidebarAction.close()]).catch(
        reportError,
      );
      return;
    }
    saving
      .then(() =>
        browser.runtime.sendMessage({
          type: 'panoplie-open-popup',
          windowId: id,
        } satisfies PopupRequest),
      )
      .catch(reportError);
  }

  const toSidePanel = surface === 'popup';
  const label = toSidePanel ? i18n.t('displaySwitch.toSidePanel') : i18n.t('displaySwitch.toPopup');

  return (
    <Tooltip label={label}>
      <button
        className="button button--icon button--quiet screen-header__button"
        type="button"
        aria-label={label}
        data-tour="display"
        onClick={() => {
          if (toSidePanel) {
            openSidePanel(windowId);
          } else {
            openPopup(windowId);
          }
        }}
      >
        <Icon icon={toSidePanel ? PanelRight : PictureInPicture2} />
      </button>
    </Tooltip>
  );
}
