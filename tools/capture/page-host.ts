import { addToPage } from '@/utils/page-picker';
import type { CaptureSetup } from './messages';

export const hostAttribute = 'data-panoplie-capture';
export const removeEvent = 'panoplie-remove';

export interface PageHost {
  host: HTMLElement;
  shadow: ShadowRoot;
  signal: AbortSignal;
  remove: () => void;
}

export function cancelShownHost(): void {
  document.querySelector(`[${hostAttribute}]`)?.dispatchEvent(new Event(removeEvent));
}

// One capture at a time: starting another one cancels what the page still shows of the first.
export function showPageHost(style: string, onCancel: () => void): PageHost {
  cancelShownHost();

  const host = document.createElement('div');
  host.setAttribute(hostAttribute, '');
  host.style.cssText = `all: initial; position: fixed; z-index: 2147483647; ${style}`;
  const shadow = host.attachShadow({ mode: 'closed' });
  const controller = new AbortController();
  const { signal } = controller;

  function remove(): void {
    controller.abort();
    host.remove();
  }

  function cancel(): void {
    remove();
    onCancel();
  }

  host.addEventListener(removeEvent, cancel, { signal });
  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopImmediatePropagation();
        cancel();
      }
    },
    { capture: true, signal },
  );
  addToPage(host);
  return { host, shadow, signal, remove };
}

export function element(tag: string, className: string, text = ''): HTMLElement {
  const created = document.createElement(tag);
  created.className = className;
  created.textContent = text;
  return created;
}

// In pixels: the page can change the size of a rem, and its colors never reach the shadow root.
export function addPanel(
  shadow: ShadowRoot,
  { colors, theme }: CaptureSetup,
  css: string,
): HTMLElement {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(`
.panel {${colors.light}
  box-sizing: border-box;
  border: 1px solid var(--border);
  border-radius: 14px;
  background: var(--background);
  color: var(--text);
  font: 500 14px/20px system-ui, sans-serif;
  box-shadow: 0 8px 28px rgb(0 0 0 / 35%);
}
.panel--dark {${colors.dark}
}
@media (prefers-color-scheme: dark) {
  .panel--system {${colors.dark}
  }
}
.button {
  box-sizing: border-box;
  margin: 0;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text);
  font: inherit;
  cursor: pointer;
}
.button:hover {
  background: var(--hover);
}
.button:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
.icon {
  flex: none;
  width: 20px;
  height: 20px;
}
${css}`);
  shadow.adoptedStyleSheets = [sheet];
  const panel = element('div', `panel panel--${theme}`);
  shadow.append(panel);
  return panel;
}
