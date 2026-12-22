import { browser } from 'wxt/browser';

const eventName = 'panoplie-page-effects';
const removedKey = 'page-effects-removed';

// Tools that change the page announce it, so the active effects banner reads the page again.
export function announcePageEffects(): void {
  globalThis.dispatchEvent(new Event(eventName));
}

export function onPageEffects(listener: () => void): () => void {
  globalThis.addEventListener(eventName, listener);
  return () => globalThis.removeEventListener(eventName, listener);
}

// The badge in the page removes the effects from the background: open panels learn it through storage.
export async function announceRemovedFromPage(): Promise<void> {
  await browser.storage.session.set({ [removedKey]: Date.now() });
}

export function onRemovedFromPage(listener: () => void): () => void {
  const onChanged = (changes: Record<string, unknown>, area: string) => {
    if (area === 'session' && removedKey in changes) {
      listener();
    }
  };
  browser.storage.onChanged.addListener(onChanged);
  return () => browser.storage.onChanged.removeListener(onChanged);
}
