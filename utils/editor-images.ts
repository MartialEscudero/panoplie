import { browser, type Browser } from 'wxt/browser';
import type { CaptureTile, EditorInput } from './editor-messages';

export interface EditedTab {
  id: number;
  windowId: number;
  index: number;
  url?: string;
}

interface OpenedImage {
  input: EditorInput;
  tiles: CaptureTile[];
  tabId: number | null;
}

// Kept in memory only, and only until the editor has read them: a capture can show private data.
const openedImages = new Map<string, OpenedImage>();

export function knownTab(tab: Browser.tabs.Tab | undefined): EditedTab {
  if (tab?.id === undefined) {
    throw new Error('No active tab was found.');
  }
  return { id: tab.id, windowId: tab.windowId, index: tab.index, url: tab.url };
}

export async function openEditor(
  input: EditorInput,
  tab: EditedTab | null,
  tiles: CaptureTile[] = [],
): Promise<void> {
  const id = crypto.randomUUID();
  const opened: OpenedImage = { input, tiles, tabId: null };
  openedImages.set(id, opened);
  const editor = await browser.tabs.create({
    url: `${browser.runtime.getURL('/editor.html')}?id=${id}`,
    ...(tab !== null && { windowId: tab.windowId, index: tab.index + 1, openerTabId: tab.id }),
  });
  opened.tabId = editor.id ?? null;
}

export function readEditorInput(id: string): EditorInput | null {
  const opened = openedImages.get(id);
  if (opened !== undefined && opened.tiles.length === 0) {
    openedImages.delete(id);
  }
  return opened?.input ?? null;
}

export function readEditorTile(id: string, index: number): CaptureTile {
  const opened = openedImages.get(id);
  const tile = opened?.tiles[index];
  if (opened === undefined || tile === undefined) {
    throw new Error('A part of the capture is missing.');
  }
  if (index === opened.tiles.length - 1) {
    openedImages.delete(id);
  }
  return tile;
}

export function forgetEditorTab(tabId: number): void {
  for (const [id, opened] of openedImages) {
    if (opened.tabId === tabId) {
      openedImages.delete(id);
    }
  }
}
