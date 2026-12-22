import { runInTab } from './active-tab';
import { logoShapes, logoViewBox } from './logo';
import { i18n, language, loadLanguage } from './i18n';
import {
  effectItems,
  hasPageEffects,
  isEffectKey,
  readPageEffects,
  removePageEffect,
  removePageEffects,
  type EffectKey,
  type PageEffects,
} from './page-effects';
import { announceRemovedFromPage } from './page-effects-event';
import { overlayColors } from './overlay-colors';
import type { Palette } from './palettes';
import { palette, theme, type Theme } from './preferences';

export const removeEffectsMessage = 'panoplie-remove-effects';

export interface RemoveEffectsRequest {
  type: typeof removeEffectsMessage;
  effect?: EffectKey;
}

export function isRemoveEffectsRequest(message: unknown): message is RemoveEffectsRequest {
  if (typeof message !== 'object' || message === null) {
    return false;
  }
  const { type, effect } = message as { type?: unknown; effect?: unknown };
  return type === removeEffectsMessage && (effect === undefined || isEffectKey(effect));
}

interface BadgeTexts {
  title: string;
  open: string;
  close: string;
  effects: { key: EffectKey; label: string; remove: string }[];
  remove: string;
  error: string;
}

interface BadgeLook {
  theme: Theme;
  colors: { light: string; dark: string };
  shapes: typeof logoShapes;
  viewBox: string;
}

interface ExtensionGlobal {
  runtime?: { sendMessage: (message: unknown) => Promise<unknown> };
}

// Injected into the page: no imports and no outer variables.
function renderEffectsBadge(texts: BadgeTexts | null, look: BadgeLook, messageType: string): void {
  const previous = document.querySelector('[data-panoplie-badge]');
  const wasOpen = previous?.hasAttribute('data-open') ?? false;
  previous?.remove();
  if (texts === null) {
    return;
  }
  const extension = globalThis as unknown as {
    browser?: ExtensionGlobal;
    chrome?: ExtensionGlobal;
  };
  // An element with the id "browser" shows up as a global in Chrome: only the real runtime has functions.
  const runtime = (
    typeof extension.browser?.runtime?.sendMessage === 'function'
      ? extension.browser
      : extension.chrome
  )?.runtime;
  if (!runtime) {
    throw new Error('The extension runtime is not available in this page.');
  }

  const { light, dark } = look.colors;
  // Pixels and explicit text spacing: the page font size and the spacing tool must not change the badge.
  const styles = `
.badge {${light}
  position: fixed; inset: auto 16px 16px auto; z-index: 2147483647;
  display: flex; flex-direction: column-reverse; align-items: flex-end; gap: 8px;
  width: auto; height: auto; margin: 0; padding: 0; overflow: visible;
  border: 0; background: transparent; color: var(--text);
  font: 14px/1.45 system-ui, sans-serif; letter-spacing: normal; word-spacing: normal; text-align: left;
}
.badge--dark {${dark}}
@media (prefers-color-scheme: dark) { .badge--system {${dark}} }
.badge__bubble {
  position: relative; display: flex; align-items: center; justify-content: center;
  width: 44px; height: 44px; padding: 0; border: 2px solid var(--ring); border-radius: 50%;
  background: var(--text); color: var(--background); box-shadow: 0 4px 12px rgb(0 0 0 / 35%); cursor: pointer;
}
.badge__bubble:hover { background: var(--accent); }
.badge__count {
  position: absolute; top: -4px; right: -4px; min-width: 18px; height: 18px; padding: 0 4px;
  box-sizing: border-box; border-radius: 9px; background: var(--ring); color: var(--text);
  font: 700 11px/18px system-ui, sans-serif; text-align: center;
}
.badge__icon { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.badge__panel {
  display: flex; flex-direction: column; gap: 12px; box-sizing: border-box;
  width: min(300px, calc(100vw - 32px)); padding: 16px;
  border: 1px solid var(--border); border-radius: 12px; background: var(--background);
  box-shadow: 0 8px 24px rgb(0 0 0 / 35%);
}
.badge__panel--closed { display: none; }
.badge__header { display: flex; align-items: center; gap: 8px; }
.badge__logo { flex-shrink: 0; width: 28px; height: 28px; }
.badge__title { flex-grow: 1; margin: 0; font-size: 16px; font-weight: 600; }
.badge__close {
  display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;
  padding: 0; border: 0; border-radius: 6px; background: transparent; color: inherit; cursor: pointer;
}
.badge__close:hover { background: var(--hover); }
.badge__list { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }
.badge__item {
  display: flex; align-items: center; gap: 4px; padding: 2px 2px 2px 10px;
  border: 1px solid var(--border); border-radius: 8px;
}
.badge__label { flex-grow: 1; }
.badge__drop {
  display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 28px; height: 28px;
  padding: 0; border: 0; border-radius: 6px; background: transparent; color: var(--muted); cursor: pointer;
}
.badge__drop:hover { background: var(--hover); color: var(--text); }
.badge__drop:disabled { cursor: default; opacity: 0.5; }
.badge__drop .badge__icon { width: 16px; height: 16px; }
.badge__remove {
  align-self: flex-start; padding: 6px 14px; border: 0; border-radius: 999px;
  background: var(--text); color: var(--background); font: 600 13px/1.4 system-ui, sans-serif; cursor: pointer;
}
.badge__remove:disabled { cursor: default; opacity: 0.6; }
.badge__error { margin: 0; color: var(--error); font-size: 13px; }
.badge__error:empty { display: none; }
`;

  const namespace = 'http://www.w3.org/2000/svg';
  function icon(paths: string[]): SVGSVGElement {
    const root = document.createElementNS(namespace, 'svg');
    root.setAttribute('class', 'badge__icon');
    root.setAttribute('viewBox', '0 0 24 24');
    paths.forEach((d) => {
      const path = document.createElementNS(namespace, 'path');
      path.setAttribute('d', d);
      root.append(path);
    });
    return root;
  }
  function element<Tag extends keyof HTMLElementTagNameMap>(
    tag: Tag,
    className: string,
    text?: string,
  ): HTMLElementTagNameMap[Tag] {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) {
      node.textContent = text;
    }
    return node;
  }
  function button(className: string, label: string): HTMLButtonElement {
    const node = element('button', className);
    node.type = 'button';
    node.title = label;
    // Clicks only: the badge never takes the focus from the audited page.
    node.tabIndex = -1;
    node.addEventListener('mousedown', (event) => event.preventDefault());
    return node;
  }

  // A visual aid: out of the accessibility tree, like the other overlays.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-badge', '');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'all: initial; position: absolute; width: 0; height: 0;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles);
  shadow.adoptedStyleSheets = [sheet];

  // The top layer keeps the badge out of the vision filter; the attribute keeps it out of the user style sheets.
  const root = element('div', `badge badge--${look.theme}`);
  root.setAttribute('popover', 'manual');
  root.setAttribute('data-panoplie-ui', '');

  const bubble = button('badge__bubble', texts.open);
  bubble.append(
    icon([
      'm12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z',
      'm22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65',
      'm22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65',
    ]),
    element('span', 'badge__count', String(texts.effects.length)),
  );

  const panel = element('section', wasOpen ? 'badge__panel' : 'badge__panel badge__panel--closed');
  const header = element('div', 'badge__header');
  const logo = document.createElementNS(namespace, 'svg');
  logo.setAttribute('class', 'badge__logo');
  logo.setAttribute('viewBox', look.viewBox);
  look.shapes.forEach(({ path, fill }) => {
    const shape = document.createElementNS(namespace, 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', fill);
    logo.append(shape);
  });
  const close = button('badge__close', texts.close);
  close.append(icon(['M18 6 6 18', 'm6 6 12 12']));
  header.append(logo, element('h2', 'badge__title', texts.title), close);
  const list = element('ul', 'badge__list');
  const error = element('p', 'badge__error');
  const errorText = texts.error;
  const sendMessage = runtime.sendMessage.bind(runtime);
  const buttons: HTMLButtonElement[] = [];
  function send(effect: EffectKey | undefined): void {
    buttons.forEach((node) => (node.disabled = true));
    error.textContent = '';
    const fail = (): void => {
      error.textContent = errorText;
      buttons.forEach((node) => (node.disabled = false));
    };
    sendMessage({ type: messageType, effect }).then((answer) => {
      if (typeof answer === 'object' && answer !== null && 'error' in answer) {
        fail();
      }
    }, fail);
  }
  texts.effects.forEach((effect) => {
    const item = element('li', 'badge__item');
    const drop = button('badge__drop', effect.remove);
    drop.append(icon(['M18 6 6 18', 'm6 6 12 12']));
    drop.addEventListener('click', () => send(effect.key));
    buttons.push(drop);
    item.append(element('span', 'badge__label', effect.label), drop);
    list.append(item);
  });
  const remove = button('badge__remove', texts.remove);
  remove.textContent = texts.remove;
  remove.addEventListener('click', () => send(undefined));
  buttons.push(remove);
  panel.append(header, list, remove, error);
  root.append(bubble, panel);

  function setOpen(open: boolean): void {
    panel.classList.toggle('badge__panel--closed', !open);
    host.toggleAttribute('data-open', open);
  }
  setOpen(wasOpen);
  bubble.addEventListener('click', () => setOpen(panel.classList.contains('badge__panel--closed')));
  close.addEventListener('click', () => setOpen(false));

  shadow.append(root);
  document.documentElement.append(host);
  if (typeof root.showPopover === 'function') {
    root.showPopover();
  }
}

function badgeLook(chosenTheme: Theme, chosenPalette: Palette): BadgeLook {
  return {
    theme: chosenTheme,
    colors: overlayColors[chosenPalette],
    shapes: logoShapes,
    viewBox: logoViewBox,
  };
}

export async function syncPageBadge(effects: PageEffects): Promise<void> {
  const texts: BadgeTexts | null = hasPageEffects(effects)
    ? {
        title: i18n.t('effects.badge.title'),
        open: i18n.t('effects.badge.open'),
        close: i18n.t('effects.badge.close'),
        effects: effectItems(effects).map((item) => ({
          key: item.key,
          label: item.label,
          remove: i18n.t('effects.badge.removeOne', [item.label]),
        })),
        remove: i18n.t('effects.removeAll'),
        error: i18n.t('effects.badge.error'),
      }
    : null;
  const [themeValue, paletteValue] = await Promise.all([theme.getValue(), palette.getValue()]);
  const look = badgeLook(themeValue, paletteValue);
  await runInTab(effects.tabId, renderEffectsBadge, [texts, look, removeEffectsMessage]);
}

export async function removeEffectsFromPage(
  tab: { id: number; url?: string },
  effect: EffectKey | undefined,
): Promise<void> {
  const effects = await readPageEffects(tab);
  await (effect === undefined ? removePageEffects(effects) : removePageEffect(effects, effect));
  // Unblocking scripts reloads the page, which removes the badge with it.
  const reloads = effect === undefined ? effects.scriptsBlocked : effect === 'scripts';
  if (!reloads) {
    await loadLanguage(await language.getValue());
    await syncPageBadge(await readPageEffects(tab));
  }
  await announceRemovedFromPage();
}
