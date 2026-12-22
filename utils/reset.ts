import { browser } from 'wxt/browser';
import { mediaAccess } from './media-badges';

// Not settings: forgetting the sites granted for a rule or a check would leave their access granted.
const keptKeys = ['ruleSites', 'checkOrigins'];

export async function resetPanoplie(): Promise<void> {
  if (
    (await browser.permissions.contains(mediaAccess)) &&
    !(await browser.permissions.remove(mediaAccess))
  ) {
    throw new Error('The browser kept the access to all sites.');
  }
  const stored = await browser.storage.local.get(null);
  await browser.storage.local.remove(Object.keys(stored).filter((key) => !keptKeys.includes(key)));
  await browser.storage.sync.clear();
}
