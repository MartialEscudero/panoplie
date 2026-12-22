import { browser, type Browser } from 'wxt/browser';
import { setBadgesVisible } from '@/utils/badge-visibility';
import { knownTab, openEditor, type EditedTab } from '@/utils/editor-images';
import type { CaptureRegion, CaptureTile } from '@/utils/editor-messages';
import { errorMessage } from '@/utils/error-message';
import { i18n, language, loadLanguage } from '@/utils/i18n';
import { captureName } from '@/utils/image-names';
import { overlayColors } from '@/utils/overlay-colors';
import { palette, theme } from '@/utils/preferences';
import type { CaptureMessage, CaptureMode, CaptureSetup } from './messages';

// Chrome refuses more than two captures of a tab per second.
const captureInterval = import.meta.env.FIREFOX ? 0 : 550;

const delays = [0, 3, 5];

// Kept in memory only: a capture can show private data.
const pageTiles = new Map<number, CaptureTile[]>();
const pageModes = new Map<number, CaptureSetup['mode']>();
let lastCapture = 0;

function wait(duration: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, duration));
}

async function chosenTexts(): Promise<void> {
  await loadLanguage(await language.getValue());
}

async function checkStillShown(tab: EditedTab): Promise<void> {
  const current = await browser.tabs.get(tab.id);
  if (!current.active || current.windowId !== tab.windowId) {
    await chosenTexts();
    throw new Error(i18n.t('capture.errors.tabChanged'));
  }
}

// The browser captures whatever tab is in front: another tab must never end up in the image.
async function captureTab(tab: EditedTab): Promise<string> {
  await wait(Math.max(0, lastCapture + captureInterval - Date.now()));
  await checkStillShown(tab);
  lastCapture = Date.now();
  const source = await browser.tabs.captureVisibleTab(tab.windowId, { format: 'png' });
  await checkStillShown(tab);
  return source;
}

// Leaves the page the time to draw itself without its badges.
const badgeTime = 200;

// A page busy with a long script does not answer: it is captured as it is.
const answerTime = 500;

// Without waiting for the page to be loaded: its loading can be what the user captures.
async function showBadges(tab: EditedTab, visible: boolean): Promise<boolean> {
  const [injection] = await browser.scripting.executeScript({
    target: { tabId: tab.id },
    func: setBadgesVisible,
    args: [visible],
    injectImmediately: true,
  });
  return injection?.result === true;
}

async function captureWithoutBadges(tab: EditedTab): Promise<string> {
  // A page where Panoplie cannot run a script, such as a PDF, has no badge to hide.
  const hidden = showBadges(tab, false).catch(() => false);
  const hasBadges = await Promise.race([hidden, wait(answerTime).then(() => false)]);
  try {
    if (hasBadges) {
      await wait(badgeTime);
    }
    return await captureTab(tab);
  } finally {
    // Not awaited: a page left meanwhile has no badge to show again, and the image is already taken.
    hidden.then((had) => had && showBadges(tab, true)).catch(() => undefined);
  }
}

// Always shown in a tab of the editor: the panel is closed and a shortcut has no screen.
async function openError(reason: string, tab: EditedTab): Promise<void> {
  await chosenTexts();
  await openEditor({ kind: 'error', error: i18n.t('capture.error', [reason]) }, tab);
}

async function startInPage(mode: CaptureSetup['mode'], tab: EditedTab): Promise<void> {
  pageModes.set(tab.id, mode);
  await browser.scripting.executeScript({
    target: { tabId: tab.id },
    files: ['/capture-page.js'],
  });
}

async function activeTab(): Promise<EditedTab> {
  const [tab] = await browser.tabs.query({ active: true, lastFocusedWindow: true });
  return knownTab(tab);
}

async function openMenu(): Promise<true> {
  const tab = await activeTab();
  try {
    await startInPage(null, tab);
  } catch (error: unknown) {
    await openError(errorMessage(error), tab);
  }
  return true;
}

async function captureSetup(tabId: number): Promise<CaptureSetup> {
  const mode = pageModes.get(tabId);
  pageModes.delete(tabId);
  if (mode === undefined) {
    throw new Error('No capture was asked for this tab.');
  }
  const [chosenTheme, chosenPalette] = await Promise.all([
    theme.getValue(),
    palette.getValue(),
    chosenTexts(),
  ]);
  return {
    mode,
    theme: chosenTheme,
    colors: overlayColors[chosenPalette],
    texts: {
      modes: {
        visible: i18n.t('capture.modes.visible'),
        zone: i18n.t('capture.modes.zone'),
        page: i18n.t('capture.modes.page'),
      },
      menu: i18n.t('tools.capture.name'),
      close: i18n.t('capture.close'),
      delay: i18n.t('capture.delay.legend'),
      delays: delays.map((seconds) => ({
        seconds,
        label:
          seconds === 0
            ? i18n.t('capture.delay.none')
            : i18n.t('capture.delay.seconds', [String(seconds)]),
      })),
      zoneHelp: i18n.t('capture.zone.help'),
      zoneParent: i18n.t('capture.zone.parent'),
      cancel: i18n.t('capture.cancel'),
      loading: i18n.t('capture.loading'),
    },
  };
}

async function addTile(
  tab: EditedTab,
  index: number,
  scroll: Omit<CaptureTile, 'source'>,
): Promise<true> {
  const tiles = index === 0 ? [] : (pageTiles.get(tab.id) ?? []);
  if (tiles.length !== index) {
    throw new Error('A part of the capture is missing.');
  }
  tiles.push({ source: await captureTab(tab), ...scroll });
  pageTiles.set(tab.id, tiles);
  return true;
}

async function endCapture(
  tab: EditedTab,
  region: CaptureRegion | null,
  error: string | null,
): Promise<true> {
  const tiles = pageTiles.get(tab.id) ?? [];
  pageTiles.delete(tab.id);
  if (error !== null) {
    await openError(error, tab);
  } else if (region !== null) {
    const name = captureName(tab.url, new Date());
    await openEditor({ kind: 'capture', name, tileCount: tiles.length, region }, tab, tiles);
  }
  return true;
}

export async function answerCaptureMessage(
  message: CaptureMessage,
  sender: Browser.runtime.MessageSender,
): Promise<unknown> {
  switch (message.type) {
    case 'panoplie-capture-menu':
      return openMenu();
    case 'panoplie-capture-setup':
      return captureSetup(knownTab(sender.tab).id);
    case 'panoplie-capture-tile':
      return addTile(knownTab(sender.tab), message.index, {
        scrollX: message.scrollX,
        scrollY: message.scrollY,
      });
    case 'panoplie-capture-end':
      return endCapture(knownTab(sender.tab), message.region, message.error);
  }
}

const commandModes: Partial<Record<string, CaptureMode>> = {
  'capture-visible': 'visible',
  'capture-zone': 'zone',
  'capture-page': 'page',
};

export function isCaptureCommand(command: string): boolean {
  return commandModes[command] !== undefined;
}

export async function captureFromShortcut(command: string): Promise<void> {
  const mode = commandModes[command];
  if (mode === undefined) {
    return;
  }
  const tab = await activeTab();
  try {
    if (mode === 'visible') {
      // This one also works where Panoplie cannot run a script in the page, such as a PDF.
      const source = await captureWithoutBadges(tab);
      await openEditor({ kind: 'image', name: captureName(tab.url, new Date()), source }, tab);
    } else {
      await startInPage(mode, tab);
    }
  } catch (error: unknown) {
    await openError(errorMessage(error), tab);
  }
}

export function forgetTabCapture(tabId: number): void {
  pageModes.delete(tabId);
  pageTiles.delete(tabId);
}
