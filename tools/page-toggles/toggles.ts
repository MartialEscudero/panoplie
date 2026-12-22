import { browser } from 'wxt/browser';
import { runInTab } from '@/utils/active-tab';
import { announcePageEffects } from '@/utils/page-effects-event';
import { blocksScripts, scriptBlockingRule } from './rule';

export const isScriptBlockingSupported = browser.declarativeNetRequest !== undefined;

// A user style sheet beats every page style and revert falls back to browser defaults; SVG keeps its own, set by attributes.
const noStyles =
  ':root { --panoplie-css-disabled: 1 !important; } :not(svg, svg *, [data-panoplie-ui], [data-panoplie-ui] *), ::before, ::after { all: revert !important; }';

function hasNoStyles(): boolean {
  return (
    getComputedStyle(document.documentElement).getPropertyValue('--panoplie-css-disabled') !== ''
  );
}

export async function readScriptsBlocked(tabId: number, host: string | null): Promise<boolean> {
  if (!isScriptBlockingSupported || host === null) {
    return false;
  }
  return blocksScripts(await browser.declarativeNetRequest.getSessionRules(), tabId, host);
}

export async function setScriptsBlocked(
  tabId: number,
  host: string,
  blocked: boolean,
): Promise<void> {
  await browser.declarativeNetRequest.updateSessionRules(
    blocked
      ? { removeRuleIds: [tabId], addRules: [scriptBlockingRule(tabId, host)] }
      : { removeRuleIds: [tabId] },
  );
  // The header only applies to a new response, so the page must not come from the cache.
  await browser.tabs.reload(tabId, { bypassCache: true });
  announcePageEffects();
}

export function readStylesDisabled(tabId: number): Promise<boolean> {
  return runInTab(tabId, hasNoStyles, []);
}

export async function setStylesDisabled(tabId: number, disabled: boolean): Promise<void> {
  const injection = { target: { tabId, allFrames: true }, css: noStyles, origin: 'USER' } as const;
  await (disabled
    ? browser.scripting.insertCSS(injection)
    : browser.scripting.removeCSS(injection));
  announcePageEffects();
}
