import { browser, type Browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import {
  answerCaptureMessage,
  captureFromShortcut,
  forgetTabCapture,
  isCaptureCommand,
} from 'shotbrush-core/capture/background';
import { isCaptureMessage } from 'shotbrush-core/capture/messages';
import { saveColor } from '@/tools/color-picker/color-history';
import { isColorPick } from '@/tools/color-picker/picker';
import { answerEditorMessage } from 'shotbrush-core/editor/background';
import type { LocalMediaRead } from '@/tools/media-info/local-file';
import type { MediaKind } from '@/tools/media-info/media';
import {
  isLocalMediaRequest,
  isMediaPageMessage,
  isMediaSetupRequest,
  mediaReadRequest,
} from '@/tools/media-info/messages';
import { mediaSetup } from '@/tools/media-info/setup';
import { reflowRuleId, removeReflowRule } from '@/tools/reflow/view';
import { forgetEditorTab } from 'shotbrush-core/utils/editor-images';
import { isEditorMessage } from 'shotbrush-core/utils/editor-messages';
import { captureApp } from '@/utils/capture-app';
import { errorMessage } from '@/utils/error-message';
import { mediaBadges, syncMediaDetector } from '@/utils/media-badges';
import { isRemoveEffectsRequest, removeEffectsFromPage } from '@/utils/page-badge';
import {
  applyDisplayMode,
  displayMode,
  firefoxSidebarAction,
  isPopupRequest,
  lastActionClick,
  toolbarAction,
  type DisplayMode,
} from '@/utils/display-mode';
import {
  forgetCheckAccess,
  needsSiteAccess,
  panelPort,
  releaseUnusedSites,
  removeCheckAccess,
  siteAccessPort,
} from '@/utils/site-access';

function reportError(error: unknown): void {
  console.error('Panoplie:', error);
}

function apply(mode: DisplayMode): void {
  applyDisplayMode(mode).catch(reportError);
}

type LocalRead = { value: LocalMediaRead } | { error: string };

let localReads: Promise<unknown> = Promise.resolve();

async function readInOffscreen(url: string, kind: MediaKind): Promise<LocalRead> {
  if (browser.offscreen === undefined) {
    throw new Error('This browser cannot read local files for Panoplie.');
  }
  if (!(await browser.offscreen.hasDocument())) {
    await browser.offscreen.createDocument({
      url: 'media-reader.html',
      reasons: ['BLOBS'],
      justification:
        'Reads a local image or video that the user opened, to show its size and metadata.',
    });
  }
  try {
    const read = (await browser.runtime.sendMessage(mediaReadRequest(url, kind))) as
      LocalRead | undefined;
    if (read === undefined) {
      throw new Error('The offscreen reader did not answer.');
    }
    return read;
  } finally {
    await browser.offscreen.closeDocument();
  }
}

// A service worker cannot read local files: Chrome reads them in its single offscreen document, one at a time.
function readLocalMedia(url: string, kind: MediaKind): Promise<LocalRead> {
  const read = localReads.then(() => readInOffscreen(url, kind));
  localReads = read.then(
    () => undefined,
    () => undefined,
  );
  return read;
}

function syncMedia(): void {
  syncMediaDetector().catch(reportError);
}

async function showMediaBadges(tabId: number, frameId: number): Promise<void> {
  const { info, edit } = await mediaBadges.getValue();
  const target = { tabId, frameIds: [frameId] };
  if (info) {
    await browser.scripting.executeScript({ target, files: ['/media-info.js'] });
  }
  if (edit) {
    await browser.scripting.executeScript({ target, files: ['/image-edit.js'] });
  }
}

function applyStoredMode(): void {
  displayMode.getValue().then(apply, reportError);
}

// The panel closes first: closing it after would give the focus back to the page and close the popup.
async function switchToPopup(windowId: number): Promise<void> {
  if (typeof browser.sidePanel.close === 'function') {
    await browser.sidePanel.close({ windowId });
  }
  await toolbarAction.openPopup({ windowId });
}

// Script blocking uses the tab id as its rule id: on Firefox, its site access goes with the closed tab.
async function forgetTabRules(tabId: number): Promise<void> {
  await browser.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [tabId, reflowRuleId(tabId)],
  });
  await releaseSites();
}

const openPanels = new Set<Browser.runtime.Port>();
const checkPorts = new Set<Browser.runtime.Port>();

// Resolves once the page has the whole width of the window again.
async function closePanels(): Promise<void> {
  // Firefox only closes its sidebar for a user action, so close() must run before any await.
  if (firefoxSidebarAction) {
    if (openPanels.size === 0) {
      return;
    }
    await firefoxSidebarAction.close();
  } else {
    const panels = await browser.runtime.getContexts({ contextTypes: ['SIDE_PANEL'] });
    if (panels.length === 0 || typeof browser.sidePanel?.close !== 'function') {
      return;
    }
    // Chrome gives no window for the context of a panel: only the one of the capture has to close.
    const { id: windowId } = await browser.windows.getLastFocused();
    if (windowId === undefined) {
      throw new Error('No focused window was found.');
    }
    await browser.sidePanel.close({ windowId });
  }
  await new Promise((resolve) => setTimeout(resolve, 400));
}

async function releaseSites(): Promise<void> {
  if (needsSiteAccess) {
    await releaseUnusedSites(openPanels.size > 0);
  }
}

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(applyStoredMode);
  browser.runtime.onStartup.addListener(applyStoredMode);
  browser.runtime.onInstalled.addListener(syncMedia);
  browser.runtime.onStartup.addListener(syncMedia);
  browser.permissions.onAdded.addListener(syncMedia);
  browser.permissions.onRemoved.addListener(syncMedia);
  browser.runtime.onStartup.addListener(() => {
    releaseSites().catch(reportError);
  });
  browser.runtime.onStartup.addListener(() => {
    forgetCheckAccess().catch(reportError);
  });
  displayMode.watch(apply);

  toolbarAction.onClicked.addListener((tab) => {
    // Firefox only opens the sidebar from a user action, so open() must run before any await.
    firefoxSidebarAction?.open().catch(reportError);
    if (tab.windowId === undefined) {
      return;
    }
    if (browser.sidePanel) {
      browser.sidePanel.open({ windowId: tab.windowId }).catch(reportError);
    }
    lastActionClick.setValue({ windowId: tab.windowId, at: Date.now() }).catch(reportError);
  });

  browser.commands?.onCommand.addListener((command) => {
    if (isCaptureCommand(command)) {
      // The panel would take a part of the width to capture.
      closePanels()
        .catch(reportError)
        .then(() => captureFromShortcut(command, captureApp))
        .catch(reportError);
    }
  });

  browser.tabs.onRemoved.addListener((tabId) => {
    forgetTabCapture(tabId);
    forgetEditorTab(tabId);
  });

  // Session rules outlive their tab until the browser restarts.
  browser.tabs.onRemoved.addListener((tabId) => {
    if (browser.declarativeNetRequest !== undefined) {
      forgetTabRules(tabId).catch(reportError);
    }
  });

  // A new page in the tab drops the 320 px view: its frame rule goes with it.
  browser.tabs.onUpdated.addListener((tabId, change) => {
    if (change.status === 'loading') {
      removeReflowRule(tabId).then(releaseSites).catch(reportError);
    }
  });

  browser.runtime.onConnect.addListener((port) => {
    if (port.name === panelPort && port.sender?.id === browser.runtime.id) {
      openPanels.add(port);
      port.onDisconnect.addListener(() => {
        openPanels.delete(port);
        releaseSites().catch(reportError);
      });
      return;
    }
    if (port.name !== siteAccessPort || port.sender?.id !== browser.runtime.id) {
      return;
    }
    checkPorts.add(port);
    port.onDisconnect.addListener(() => {
      checkPorts.delete(port);
      if (checkPorts.size === 0) {
        removeCheckAccess().catch(reportError);
      }
    });
  });

  // The color picker saves here: in popup mode, the popup closes as soon as the page is clicked.
  browser.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
    if (sender.id !== browser.runtime.id) {
      return;
    }
    if (isColorPick(message) && message.hex !== null) {
      saveColor(message.hex).catch(reportError);
      // The popup closed for the pick: it opens again on the color picker, where browsers allow it.
      const windowId = sender.tab?.windowId;
      if (message.reopenPopup && typeof toolbarAction.openPopup === 'function') {
        toolbarAction
          .openPopup(windowId === undefined ? undefined : { windowId })
          .catch(reportError);
      }
    }
    if (isPopupRequest(message)) {
      switchToPopup(message.windowId).catch(reportError);
    }
    const tabId = sender.tab?.id;
    if (isMediaPageMessage(message) && tabId !== undefined) {
      showMediaBadges(tabId, sender.frameId ?? 0).catch(reportError);
    }
    const answer = isCaptureMessage(message)
      ? answerCaptureMessage(message, sender, captureApp)
      : isEditorMessage(message)
        ? answerEditorMessage(message, sender, captureApp)
        : null;
    if (answer !== null) {
      answer.then(
        (value) => sendResponse({ value }),
        (error: unknown) => {
          reportError(error);
          sendResponse({ error: errorMessage(error) });
        },
      );
      return true;
    }
    if (isLocalMediaRequest(message)) {
      // Only the file shown in the sending tab may be read.
      if (sender.url !== message.url) {
        sendResponse({
          error: `Panoplie only reads the file shown in this tab (${sender.url ?? 'no address'}).`,
        });
        return;
      }
      readLocalMedia(message.url, message.kind).then(sendResponse, (error: unknown) =>
        sendResponse({ error: errorMessage(error) }),
      );
      return true;
    }
    if (isRemoveEffectsRequest(message) && tabId !== undefined) {
      removeEffectsFromPage({ id: tabId, url: sender.tab?.url }, message.effect)
        .then(releaseSites)
        .then(
          () => sendResponse({ done: true }),
          (error: unknown) => {
            reportError(error);
            sendResponse({ error: errorMessage(error) });
          },
        );
      return true;
    }
    if (isMediaSetupRequest(message)) {
      mediaSetup().then(sendResponse, (error: unknown) => {
        reportError(error);
        sendResponse(null);
      });
      // Keeps the channel open for the asynchronous answer, in every browser.
      return true;
    }
  });
});
