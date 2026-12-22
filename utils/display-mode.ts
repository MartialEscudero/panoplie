import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';
import type { ToolId } from './tools';

export type DisplayMode = 'popup' | 'sidepanel';

export type Surface = DisplayMode;

export const displayMode = storage.defineItem<DisplayMode>('local:displayMode', {
  fallback: 'sidepanel',
});

export interface ActionClick {
  windowId: number;
  at: number;
}

export const lastActionClick = storage.defineItem<ActionClick | null>('session:lastActionClick', {
  fallback: null,
});

export type View =
  | { name: 'home' }
  | { name: 'tool'; toolId: ToolId }
  | { name: 'settings' }
  | { name: 'report' }
  | { name: 'profiles' };

export interface ReopenTarget {
  surface: Surface;
  view: View;
}

// Written before the extension opens on another surface, so that surface shows the same screen.
export const reopenView = storage.defineItem<ReopenTarget | null>('session:reopenView', {
  fallback: null,
});

// Sent by the side panel: the background closes the panel, then opens the popup.
export interface PopupRequest {
  type: 'panoplie-open-popup';
  windowId: number;
}

export function isPopupRequest(message: unknown): message is PopupRequest {
  const request = message as PopupRequest;
  return (
    typeof message === 'object' &&
    message !== null &&
    request.type === 'panoplie-open-popup' &&
    Number.isInteger(request.windowId)
  );
}

interface FirefoxSidebarAction {
  open: () => Promise<void>;
  close: () => Promise<void>;
}

// Manifest V3 names it action, Manifest V2 (Firefox) browserAction.
export const toolbarAction = browser.action ?? browser.browserAction;

// sidebarAction only exists in Firefox and is missing from the Chrome-based types.
export const firefoxSidebarAction = (browser as { sidebarAction?: FirefoxSidebarAction })
  .sidebarAction;

export function isSidePanelSupported(): boolean {
  return browser.sidePanel !== undefined || firefoxSidebarAction !== undefined;
}

export async function applyDisplayMode(mode: DisplayMode): Promise<void> {
  const useSidePanel = mode === 'sidepanel' && isSidePanelSupported();

  if (browser.sidePanel) {
    // The background opens the panel itself: Chrome grants activeTab only when action.onClicked fires.
    await browser.sidePanel.setPanelBehavior({ openPanelOnActionClick: false });
  }
  await toolbarAction.setPopup({ popup: useSidePanel ? '' : 'popup.html' });
}

// Called during a click, before any await: Firefox only closes its sidebar for a user action.
export async function closeSurface(surface: Surface): Promise<void> {
  if (surface === 'sidepanel' && firefoxSidebarAction) {
    await firefoxSidebarAction.close();
  } else {
    window.close();
  }
}
