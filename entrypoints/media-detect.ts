import { browser } from 'wxt/browser';
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { mediaKind } from '@/tools/media-info/media';
import { mediaPageMessage } from '@/tools/media-info/messages';

// Runs on every page: it stays tiny and lets the background inject the media panel where needed.
export default defineUnlistedScript(() => {
  if (mediaKind(document.contentType) !== null) {
    browser.runtime
      .sendMessage(mediaPageMessage)
      .catch((error: unknown) => console.error('Panoplie:', error));
  }
});
