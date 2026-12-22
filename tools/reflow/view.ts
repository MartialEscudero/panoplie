import { browser, type Browser } from 'wxt/browser';
import { runInTab } from '@/utils/active-tab';
import { announcePageEffects } from '@/utils/page-effects-event';
import { pageHost } from '@/utils/url';

export const reflowWidth = 320;
export const reflowFrameAttribute = 'data-panoplie-reflow-frame';

// Script blocking uses the tab id as its rule id: the frame rule takes another range.
export function reflowRuleId(tabId: number): number {
  return 1_000_000_000 + tabId;
}

// Some sites refuse to be shown in a frame: the copy in the view drops those headers, in this tab only.
function frameRule(tabId: number, host: string): Browser.declarativeNetRequest.Rule {
  return {
    id: reflowRuleId(tabId),
    priority: 1,
    action: {
      type: 'modifyHeaders',
      responseHeaders: [
        { header: 'X-Frame-Options', operation: 'remove' },
        { header: 'Content-Security-Policy', operation: 'remove' },
      ],
    },
    // Only frames the page itself opens, so a third-party frame in the page cannot use the lifted headers.
    condition: {
      tabIds: [tabId],
      requestDomains: [host],
      initiatorDomains: [host],
      resourceTypes: ['sub_frame'],
    },
  };
}

// A fixed view cannot cover the page's own scroll bar: it is hidden while the view is shown.
function scrollBarInjection(tabId: number) {
  return {
    target: { tabId },
    css: ':root { scrollbar-width: none !important; }',
    origin: 'USER',
  } as const;
}

// Injected into the page: no imports and no outer variables.
export function isReflowViewShown(): boolean {
  return document.querySelector('[data-panoplie-reflow]') !== null;
}

// Injected into the page: no imports and no outer variables.
export function readReflowView(): { shown: boolean; host: string | null } {
  return {
    shown: document.querySelector('[data-panoplie-reflow]') !== null,
    host:
      location.protocol === 'http:' || location.protocol === 'https:' ? location.hostname : null,
  };
}

// Injected into the page: no imports and no outer variables.
async function insertView(width: number, frameAttribute: string, title: string): Promise<void> {
  document.querySelector('[data-panoplie-reflow]')?.remove();
  // Outside a shadow root, so the frame stays reachable; important inline styles resist the page CSS.
  const view = document.createElement('div');
  view.setAttribute('data-panoplie-reflow', '');
  view.setAttribute('data-panoplie-ui', '');
  view.setAttribute('popover', 'manual');
  view.style.cssText = [
    'all: initial',
    'position: fixed',
    'inset: 0',
    'z-index: 2147483646',
    'display: flex',
    'justify-content: center',
    'box-sizing: border-box',
    'width: auto',
    'height: auto',
    'max-width: none',
    'max-height: none',
    'margin: 0',
    'padding: 0',
    'overflow: hidden',
    'border: 0',
    'background: #2b2f38',
  ]
    .map((declaration) => `${declaration} !important;`)
    .join(' ');

  // A real viewport of this width: the page's media queries respond as on a small screen.
  const frame = document.createElement('iframe');
  frame.setAttribute(frameAttribute, '');
  frame.title = title;
  frame.style.cssText = [
    'all: initial',
    'display: block',
    'flex: none',
    `width: ${width}px`,
    'height: 100%',
    'border: 0',
    'background: #ffffff',
    'box-shadow: 0 0 24px rgb(0 0 0 / 40%)',
  ]
    .map((declaration) => `${declaration} !important;`)
    .join(' ');
  const loaded = new Promise<void>((resolve) =>
    frame.addEventListener('load', () => resolve(), { once: true }),
  );
  frame.src = location.href;
  view.append(frame);
  document.documentElement.append(view);
  // The top layer covers the page, whatever its own stacking and filters.
  if (typeof view.showPopover === 'function') {
    view.showPopover();
  }
  await loaded;
  // A classic scroll bar takes its width from the viewport: the frame grows by it to keep 320 px of content.
  const inner = frame.contentWindow;
  const framed = frame.contentDocument;
  if (inner !== null && framed !== null) {
    const scrollBar = inner.innerWidth - framed.documentElement.clientWidth;
    if (scrollBar > 0) {
      frame.style.setProperty('width', `${width + scrollBar}px`, 'important');
    }
  }
}

// Injected into the page: no imports and no outer variables.
export function showOverflowLimit(frameAttribute: string, label: string, color: string): void {
  if (window.frameElement?.hasAttribute(frameAttribute) !== true) {
    return;
  }
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error(`Invalid overlay color "${color}".`);
  }
  const luminance =
    (Number.parseInt(color.slice(1, 3), 16) * 299 +
      Number.parseInt(color.slice(3, 5), 16) * 587 +
      Number.parseInt(color.slice(5, 7), 16) * 114) /
    1000;
  document.querySelector('[data-panoplie-limit]')?.dispatchEvent(new Event('panoplie-remove'));
  const limit = document.documentElement.clientWidth;

  // A visual aid: out of the accessibility tree, never takes focus or clicks.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-limit', '');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText =
    'all: initial; position: absolute; top: 0; left: 0; width: 0; height: 0; z-index: 2147483647; pointer-events: none;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const zone = document.createElement('div');
  zone.setAttribute('data-panoplie-ui', '');
  const tag = document.createElement('span');
  tag.textContent = label;
  tag.style.cssText = `position: absolute; top: 4px; left: 4px; padding: 1px 6px; border-radius: 3px; background: ${color}; color: ${luminance > 150 ? '#1f2430' : '#ffffff'}; font: 600 12px/20px system-ui, sans-serif; white-space: nowrap;`;
  zone.append(tag);
  shadow.append(zone);

  // Measured without the zone, so it never widens or lengthens the page it marks.
  function draw(): void {
    zone.style.display = 'none';
    const width = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0);
    const height = Math.max(
      document.documentElement.scrollHeight,
      document.body?.scrollHeight ?? 0,
    );
    zone.style.cssText = `position: absolute; top: 0; left: ${limit}px; box-sizing: border-box; width: ${Math.max(width - limit, 0)}px; height: ${height}px; border-left: 2px dashed ${color}; background: ${color}1f;`;
  }
  const observer = new ResizeObserver(() => requestAnimationFrame(draw));
  host.addEventListener('panoplie-remove', () => {
    observer.disconnect();
    host.remove();
  });
  document.documentElement.append(host);
  draw();
  observer.observe(document.body ?? document.documentElement);
}

// Injected into the page: no imports and no outer variables.
function removeView(): void {
  document.querySelector('[data-panoplie-reflow]')?.remove();
}

export async function showReflowView(tabId: number, title: string): Promise<void> {
  const { url } = await browser.tabs.get(tabId);
  const host = url === undefined ? null : pageHost(url);
  if (host !== null && browser.declarativeNetRequest !== undefined) {
    await browser.declarativeNetRequest.updateSessionRules({
      removeRuleIds: [reflowRuleId(tabId)],
      addRules: [frameRule(tabId, host)],
    });
  }
  try {
    await browser.scripting.insertCSS(scrollBarInjection(tabId));
    await runInTab(tabId, insertView, [reflowWidth, reflowFrameAttribute, title]);
  } catch (error: unknown) {
    // The rule goes first: it lifts protections of the site, and the page may no longer be reachable.
    await removeReflowRule(tabId);
    await hideReflowView(tabId);
    throw error;
  }
  announcePageEffects();
}

export async function removeReflowRule(tabId: number): Promise<void> {
  if (browser.declarativeNetRequest === undefined) {
    return;
  }
  await browser.declarativeNetRequest.updateSessionRules({
    removeRuleIds: [reflowRuleId(tabId)],
  });
}

export async function hideReflowView(tabId: number): Promise<void> {
  await runInTab(tabId, removeView, []);
  await browser.scripting.removeCSS(scrollBarInjection(tabId));
  await removeReflowRule(tabId);
  announcePageEffects();
}
