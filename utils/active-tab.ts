import { browser } from 'wxt/browser';

export async function getActiveTab(): Promise<{ id: number; windowId: number; url?: string }> {
  const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) {
    throw new Error('No active tab was found.');
  }
  return { id: tab.id, windowId: tab.windowId, url: tab.url };
}

export async function getActiveTabId(): Promise<number> {
  return (await getActiveTab()).id;
}

// The injected function is serialized: it must not use imports or outer variables.
export async function runInTab<Args extends unknown[], Result>(
  tabId: number,
  func: (...args: Args) => Result,
  args: Args,
  world: 'ISOLATED' | 'MAIN' = 'ISOLATED',
): Promise<Awaited<Result>> {
  const [injection] = await browser.scripting.executeScript({
    target: { tabId },
    func,
    args,
    // An older Firefox refuses this key: it is only given to the tool that needs it.
    ...(world === 'MAIN' && { world }),
  });
  if (!injection) {
    throw new Error('The page returned no result.');
  }
  return injection.result as Awaited<Result>;
}

// Runs in every frame the extension can reach: the function returns nothing in the frames it skips.
export async function runInFrames<Args extends unknown[], Result>(
  tabId: number,
  func: (...args: Args) => Result,
  args: Args,
): Promise<Awaited<Result>[]> {
  const injections = await browser.scripting.executeScript({
    target: { tabId, allFrames: true },
    func,
    args,
  });
  return injections.map((injection) => injection.result as Awaited<Result>);
}
