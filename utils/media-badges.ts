import { browser } from 'wxt/browser';
import { storage } from 'wxt/utils/storage';

export type MediaBadge = 'info' | 'edit';

export const mediaAccess = { origins: ['<all_urls>'] };

// The buttons shown on an image or a video opened alone: they share one access, given back when both are off.
export const mediaBadges = storage.defineItem<Record<MediaBadge, boolean>>('local:mediaBadges', {
  fallback: { info: false, edit: false },
});

const detectorId = 'panoplie-media-detect';

// The detector runs on every page only while the user grants the optional access to all sites.
export async function syncMediaDetector(): Promise<void> {
  const [granted, registered] = await Promise.all([
    browser.permissions.contains(mediaAccess),
    browser.scripting.getRegisteredContentScripts({ ids: [detectorId] }),
  ]);
  if (granted && registered.length === 0) {
    await browser.scripting.registerContentScripts([
      { id: detectorId, js: ['media-detect.js'], matches: ['<all_urls>'], runAt: 'document_idle' },
    ]);
  } else if (!granted && registered.length > 0) {
    await browser.scripting.unregisterContentScripts({ ids: [detectorId] });
  }
}
