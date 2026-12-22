import { browser } from 'wxt/browser';
import { readLocalFile } from '@/tools/media-info/local-file';
import { isMediaReadRequest } from '@/tools/media-info/messages';
import { outcome } from '@/tools/media-info/read-metadata';

// Chrome's hidden page for the background: it reads local files, which a service worker cannot.
browser.runtime.onMessage.addListener((message: unknown, sender, sendResponse) => {
  if (sender.id !== browser.runtime.id || !isMediaReadRequest(message)) {
    return;
  }
  outcome(readLocalFile(message.url, message.kind)).then(sendResponse);
  return true;
});
