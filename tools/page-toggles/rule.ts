import type { Browser } from 'wxt/browser';

type Rule = Browser.declarativeNetRequest.Rule;

const scriptPolicy = "script-src 'none'";

// A Content-Security-Policy header blocks scripts in every browser, unlike Chrome's contentSettings.
export function scriptBlockingRule(tabId: number, host: string): Rule {
  return {
    id: tabId,
    priority: 1,
    action: {
      type: 'modifyHeaders',
      responseHeaders: [
        { header: 'Content-Security-Policy', operation: 'append', value: scriptPolicy },
      ],
    },
    condition: {
      tabIds: [tabId],
      requestDomains: [host],
      resourceTypes: ['main_frame', 'sub_frame'],
    },
  };
}

export function blocksScripts(rules: Rule[], tabId: number, host: string): boolean {
  return rules.some(
    (rule) => rule.id === tabId && rule.condition.requestDomains?.includes(host) === true,
  );
}
