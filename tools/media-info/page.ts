import { browser } from 'wxt/browser';
import { fileName } from '@/utils/file-name';
import { logoShapes, logoViewBox } from '@/utils/logo';
import { mapUrl } from '@/utils/map-providers';
import { svgIcon } from '@/utils/svg-icon';
import {
  formatBytes,
  formatDuration,
  mediaKind,
  type MediaKind,
  type MetadataSummary,
} from './media';
import type { LocalMediaRead } from './local-file';
import { localMediaRequest, mediaSetupRequest, type MediaSetup } from './messages';
import { errorText, outcome, readMetadata, type Outcome } from './read-metadata';

interface MediaInfo {
  kind: MediaKind;
  name: string;
  type: string;
  size: Outcome<number>;
  dimensions: { width: number; height: number } | null;
  duration: number | null;
  metadata: Outcome<MetadataSummary> | null;
}

const hostName = 'panoplie-media-info';

function styles(colors: { light: string; dark: string }): string {
  return `
.media-info {${colors.light}
  display: flex;
  flex-direction: column-reverse;
  align-items: flex-end;
  gap: 0.5rem;
  color: var(--text);
  font: 0.875rem/1.45 system-ui, sans-serif;
}
.media-info--dark {${colors.dark}
}
@media (prefers-color-scheme: dark) {
  .media-info--system {${colors.dark}
  }
}
.media-info__bubble {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  border: 0.125rem solid var(--ring);
  border-radius: 50%;
  background: var(--text);
  color: var(--background);
  box-shadow: 0 0.25rem 0.75rem rgb(0 0 0 / 35%);
  cursor: pointer;
}
.media-info__bubble:hover {
  background: var(--accent);
}
.media-info__bubble:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}
.media-info__icon {
  width: 1.5rem;
  height: 1.5rem;
}
.media-info__icon--small {
  width: 1rem;
  height: 1rem;
}
.media-info__panel {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  box-sizing: border-box;
  width: min(22rem, calc(100vw - 2rem));
  max-height: min(70vh, 34rem);
  padding: 1rem;
  overflow: auto;
  border: 0.0625rem solid var(--border);
  border-radius: 0.75rem;
  background: var(--background);
  box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 35%);
}
.media-info__panel--closed {
  display: none;
}
.media-info__dialog {
  box-sizing: border-box;
  width: min(48rem, calc(100vw - 2rem));
  max-height: calc(100vh - 2rem);
  padding: 0;
  overflow: auto;
  border: 0.0625rem solid var(--border);
  border-radius: 0.75rem;
  background: var(--background);
  color: var(--text);
  box-shadow: 0 1rem 3rem rgb(0 0 0 / 45%);
  font: 0.9375rem/1.5 system-ui, sans-serif;
}
.media-info__dialog::backdrop {
  background: rgb(0 0 0 / 60%);
}
.media-info__dialog-body {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem 1.5rem 1.5rem;
}
.media-info__content--large {
  --label-width: 12rem;
}
.media-info__header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.media-info__logo {
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
}
.media-info__title {
  flex-grow: 1;
  margin: 0;
  font-size: 1rem;
  font-weight: 600;
}
.media-info__close,
.media-info__expand {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  padding: 0;
  border: 0;
  border-radius: 0.375rem;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.media-info__close:hover,
.media-info__expand:hover {
  background: var(--hover);
}
.media-info__close:focus-visible,
.media-info__expand:focus-visible,
.media-info__summary:focus-visible,
.media-info__link:focus-visible {
  outline: 0.125rem solid var(--accent);
  outline-offset: 0.125rem;
}
.media-info__content {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}
.media-info__list {
  display: grid;
  grid-template-columns: var(--label-width, 7.5rem) minmax(0, 1fr);
  column-gap: 0.75rem;
  margin: 0;
}
.media-info__term,
.media-info__value {
  padding: 0.3125rem 0;
  border-top: 0.0625rem solid var(--border);
}
.media-info__term:first-of-type,
.media-info__value:first-of-type {
  border-top: 0;
}
.media-info__term {
  color: var(--muted);
  font-size: 0.75rem;
  line-height: 1.5;
  overflow-wrap: anywhere;
}
.media-info__value {
  margin: 0;
  overflow-wrap: anywhere;
}
.media-info__location {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
}
.media-info__link {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border-radius: 0.125rem;
  color: var(--accent);
  text-decoration: underline;
  text-underline-offset: 0.15em;
}
.media-info__link:hover {
  text-decoration-thickness: 0.125em;
}
.media-info__hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}
.media-info__subtitle {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
}
.media-info__text {
  margin: 0;
  color: var(--muted);
}
.media-info__error {
  margin: 0;
  color: var(--error);
  overflow-wrap: anywhere;
}
.media-info__warning {
  margin: 0;
  padding: 0.625rem 0.75rem;
  border-radius: 0.5rem;
  background: var(--error-surface);
}
.media-info__summary {
  display: flex;
  align-items: center;
  gap: 0.375rem;
  font-weight: 600;
  list-style: none;
  cursor: pointer;
}
.media-info__summary::-webkit-details-marker {
  display: none;
}
.media-info__chevron {
  display: flex;
  color: var(--muted);
  transition: transform 0.15s ease;
}
.media-info__chevron--open {
  transform: rotate(90deg);
}
.media-info__text--loading {
  display: flex;
  align-items: center;
  gap: 0.375rem;
}
.media-info__spinner {
  flex-shrink: 0;
  width: 0.875rem;
  height: 0.875rem;
  border: 0.125rem solid currentColor;
  border-right-color: transparent;
  border-radius: 50%;
  animation: media-info-turn 0.9s linear infinite;
}
@keyframes media-info-turn {
  to {
    transform: rotate(360deg);
  }
}
@media (prefers-reduced-motion: reduce) {
  .media-info__chevron {
    transition: none;
  }
  .media-info__spinner {
    animation: none;
  }
}
.media-info__group {
  margin: 0.75rem 0 0.25rem;
  color: var(--muted);
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: uppercase;
}
`;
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

function infoIcon(): SVGSVGElement {
  return svgIcon('media-info__icon', [
    'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20',
    'M12 16v-4',
    'M12 8h.01',
  ]);
}

function chevronIcon(): SVGSVGElement {
  return svgIcon('media-info__icon media-info__icon--small', ['m9 18 6-6-6-6']);
}

function externalLinkIcon(): SVGSVGElement {
  return svgIcon('media-info__icon media-info__icon--small', [
    'M15 3h6v6',
    'M10 14 21 3',
    'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
  ]);
}

function expandIcon(): SVGSVGElement {
  return svgIcon('media-info__icon media-info__icon--small', [
    'M15 3h6v6',
    'm21 3-7 7',
    'm3 21 7-7',
    'M9 21H3v-6',
  ]);
}

function closeIcon(): SVGSVGElement {
  return svgIcon('media-info__icon', ['M18 6 6 18', 'm6 6 12 12']);
}

function logo(): SVGSVGElement {
  const namespace = 'http://www.w3.org/2000/svg';
  const root = document.createElementNS(namespace, 'svg');
  root.setAttribute('class', 'media-info__logo');
  root.setAttribute('viewBox', logoViewBox);
  root.setAttribute('aria-hidden', 'true');
  root.setAttribute('focusable', 'false');
  for (const { path, fill } of logoShapes) {
    const shape = document.createElementNS(namespace, 'path');
    shape.setAttribute('d', path);
    shape.setAttribute('fill', fill);
    root.append(shape);
  }
  return root;
}

function whenLoaded(media: HTMLImageElement | HTMLMediaElement): Promise<void> {
  const loaded =
    media instanceof HTMLImageElement
      ? media.complete
      : media.readyState >= HTMLMediaElement.HAVE_METADATA;
  if (loaded) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    media.addEventListener(
      media instanceof HTMLImageElement ? 'load' : 'loadedmetadata',
      () => resolve(),
      { once: true },
    );
    media.addEventListener('error', () => reject(new Error('The media could not be loaded.')), {
      once: true,
    });
  });
}

async function fileBytes(url: string): Promise<ArrayBuffer> {
  // The browser has just downloaded the file to display it: the cache usually answers.
  const response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return response.arrayBuffer();
}

// A video can weigh gigabytes: only its headers are requested.
async function fileSize(url: string): Promise<number> {
  const response = await fetch(url, { method: 'HEAD' });
  const length = response.headers.get('Content-Length');
  if (!response.ok || length === null) {
    throw new Error(
      response.ok ? 'The server did not send the file size.' : `HTTP ${response.status}`,
    );
  }
  return Number(length);
}

export interface MediaPage {
  url: string;
  contentType: string;
}

async function collect(kind: MediaKind, page: MediaPage): Promise<MediaInfo> {
  const { url } = page;
  const media = document.querySelector(kind === 'image' ? 'img' : 'video, audio');
  if (!(media instanceof HTMLImageElement || media instanceof HTMLMediaElement)) {
    throw new Error('The media element was not found.');
  }
  await whenLoaded(media);
  const base = {
    kind,
    name: fileName(url),
    type: page.contentType,
    dimensions:
      media instanceof HTMLImageElement
        ? { width: media.naturalWidth, height: media.naturalHeight }
        : media instanceof HTMLVideoElement && media.videoWidth > 0
          ? { width: media.videoWidth, height: media.videoHeight }
          : null,
    duration: media instanceof HTMLMediaElement ? media.duration : null,
  };
  // Chrome forbids the page of a local file to read it back: the background reads it from an extension page.
  if (location.protocol === 'file:' && !import.meta.env.FIREFOX) {
    const local = (await browser.runtime.sendMessage(localMediaRequest(url, kind))) as
      Outcome<LocalMediaRead> | undefined;
    if (local === undefined) {
      throw new Error('The background did not answer.');
    }
    if ('error' in local) {
      return { ...base, size: local, metadata: kind === 'image' ? local : null };
    }
    return { ...base, size: { value: local.value.size }, metadata: local.value.metadata };
  }
  if (kind !== 'image') {
    return { ...base, size: await outcome(fileSize(url)), metadata: null };
  }
  const bytes = await outcome(fileBytes(url));
  if ('error' in bytes) {
    return { ...base, size: bytes, metadata: bytes };
  }
  return {
    ...base,
    size: { value: bytes.value.byteLength },
    metadata: await outcome(readMetadata(bytes.value)),
  };
}

function list(rows: [string, string | Node][]): HTMLDListElement {
  const node = element('dl', 'media-info__list');
  for (const [term, value] of rows) {
    const description = element('dd', 'media-info__value');
    description.append(value);
    node.append(element('dt', 'media-info__term', term), description);
  }
  return node;
}

// Opening the map sends the position to the chosen map service, so it only happens when the user clicks.
function mapLink(latitude: string, longitude: string, setup: MediaSetup): HTMLAnchorElement {
  const link = element('a', 'media-info__link', setup.mapLink);
  link.href = mapUrl(setup.mapProvider, latitude, longitude);
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.append(externalLinkIcon(), element('span', 'media-info__hidden', ` ${setup.newTab}`));
  return link;
}

function metadataSection(summary: MetadataSummary, setup: MediaSetup): HTMLElement[] {
  const { texts, metadataLabels } = setup;
  if (summary.all.length === 0 && summary.location === null) {
    return [element('p', 'media-info__text', texts.noMetadata)];
  }
  const nodes: HTMLElement[] = [];
  const rows = summary.details.map(({ key, value }): [string, string | Node] => [
    metadataLabels[key],
    value,
  ]);
  if (summary.location !== null) {
    const { latitude, longitude } = summary.location;
    nodes.push(element('p', 'media-info__warning', texts.locationWarning));
    const coordinates = [latitude.toFixed(5), longitude.toFixed(5)] as const;
    const position = element('span', 'media-info__location');
    position.append(coordinates.join(', '), mapLink(...coordinates, setup));
    rows.push([texts.location, position]);
  }
  if (rows.length > 0) {
    nodes.push(list(rows));
  }
  if (summary.all.length > 0) {
    const all = element('details', 'media-info__all');
    const chevron = element('span', 'media-info__chevron');
    chevron.append(chevronIcon());
    const toggle = element('summary', 'media-info__summary');
    toggle.append(chevron, `${texts.allMetadata} (${summary.all.length})`);
    all.append(toggle);
    all.addEventListener('toggle', () =>
      chevron.classList.toggle('media-info__chevron--open', all.open),
    );
    for (const group of new Set(summary.all.map((tag) => tag.group))) {
      const rows = summary.all
        .filter((tag) => tag.group === group)
        .map(({ name, value }): [string, string] => [name, value]);
      all.append(element('p', 'media-info__group', group), list(rows));
    }
    nodes.push(all);
  }
  return nodes;
}

function render(info: MediaInfo, setup: MediaSetup): HTMLElement[] {
  const { texts } = setup;
  const rows: [string, string][] = [
    [texts.file, info.name || texts.unavailable],
    [texts.type, info.type],
    [
      texts.weight,
      'value' in info.size
        ? formatBytes(info.size.value, setup.locale)
        : `${texts.unavailable} (${info.size.error})`,
    ],
  ];
  if (info.dimensions !== null) {
    rows.push([texts.dimensions, `${info.dimensions.width} × ${info.dimensions.height} px`]);
  }
  if (info.duration !== null) {
    rows.push([texts.duration, formatDuration(info.duration) ?? texts.unavailable]);
  }
  const nodes: HTMLElement[] = [list(rows)];
  if (info.metadata !== null) {
    nodes.push(element('h3', 'media-info__subtitle', texts.metadata));
    if ('error' in info.metadata) {
      nodes.push(
        element('p', 'media-info__error', texts.metadataError),
        element('p', 'media-info__text', info.metadata.error),
      );
    } else {
      nodes.push(...metadataSection(info.metadata.value, setup));
    }
  }
  return nodes;
}

export async function showMediaInfo(
  page: MediaPage = { url: location.href, contentType: document.contentType },
): Promise<void> {
  const kind = mediaKind(page.contentType);
  if (kind === null || document.querySelector(hostName) !== null) {
    return;
  }
  const setup = (await browser.runtime.sendMessage(mediaSetupRequest)) as MediaSetup | null;
  if (setup === null) {
    throw new Error('The background did not send the texts of the media panel.');
  }
  const { texts } = setup;

  const host = document.createElement(hostName);
  host.style.cssText =
    'all: initial; position: fixed; right: 1rem; bottom: 1rem; z-index: 2147483647;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles(setup.colors));
  shadow.adoptedStyleSheets = [sheet];

  const root = element('div', `media-info media-info--${setup.theme}`);
  const bubble = element('button', 'media-info__bubble');
  bubble.type = 'button';
  bubble.title = texts.bubble;
  bubble.setAttribute('aria-label', texts.bubble);
  bubble.setAttribute('aria-expanded', 'false');
  bubble.setAttribute('aria-controls', 'media-info-panel');
  bubble.append(infoIcon());

  const panel = element('section', 'media-info__panel media-info__panel--closed');
  panel.id = 'media-info-panel';
  panel.setAttribute('aria-labelledby', 'media-info-title');
  const header = element('div', 'media-info__header');
  const title = element('h2', 'media-info__title', texts.title);
  title.id = 'media-info-title';
  const expand = element('button', 'media-info__expand');
  expand.type = 'button';
  expand.title = texts.expand;
  expand.setAttribute('aria-label', texts.expand);
  expand.setAttribute('aria-haspopup', 'dialog');
  expand.append(expandIcon());
  const close = element('button', 'media-info__close');
  close.type = 'button';
  close.title = texts.hide;
  close.setAttribute('aria-label', texts.hide);
  close.append(closeIcon());
  header.append(logo(), title, expand, close);
  const content = element('div', 'media-info__content');
  panel.append(header, content);

  // A modal dialog makes the page inert, keeps the focus inside and closes with Escape.
  const dialog = element('dialog', 'media-info__dialog');
  dialog.setAttribute('aria-labelledby', 'media-info-dialog-title');
  const dialogBody = element('div', 'media-info__dialog-body');
  const dialogHeader = element('div', 'media-info__header');
  const dialogTitle = element('h2', 'media-info__title', texts.title);
  dialogTitle.id = 'media-info-dialog-title';
  const dialogClose = element('button', 'media-info__close');
  dialogClose.type = 'button';
  dialogClose.title = texts.close;
  dialogClose.setAttribute('aria-label', texts.close);
  dialogClose.append(closeIcon());
  dialogHeader.append(logo(), dialogTitle, dialogClose);
  const dialogContent = element('div', 'media-info__content media-info__content--large');
  dialogBody.append(dialogHeader, dialogContent);
  dialog.append(dialogBody);
  root.append(bubble, panel, dialog);
  shadow.append(root);

  let info: Promise<MediaInfo> | null = null;

  const fill = (target: HTMLElement): void => {
    const loading = element('p', 'media-info__text media-info__text--loading');
    loading.append(element('span', 'media-info__spinner'), texts.loading);
    target.replaceChildren(loading);
    info ??= collect(kind, page);
    info.then(
      (value) => target.replaceChildren(...render(value, setup)),
      (error: unknown) => {
        info = null;
        target.replaceChildren(
          element('p', 'media-info__error', texts.error),
          element('p', 'media-info__text', errorText(error)),
        );
      },
    );
  };

  const open = (): void => {
    panel.classList.remove('media-info__panel--closed');
    bubble.setAttribute('aria-expanded', 'true');
    if (info === null || !content.hasChildNodes()) {
      fill(content);
    }
  };

  const hide = (): void => {
    panel.classList.add('media-info__panel--closed');
    bubble.setAttribute('aria-expanded', 'false');
    bubble.focus();
  };

  bubble.addEventListener('click', () => {
    if (panel.classList.contains('media-info__panel--closed')) {
      open();
    } else {
      hide();
    }
  });
  close.addEventListener('click', hide);
  expand.addEventListener('click', () => {
    fill(dialogContent);
    dialog.showModal();
  });
  dialogClose.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
  dialog.addEventListener('close', () => expand.focus());
  shadow.addEventListener('keydown', (event) => {
    // Escape in the dialog only closes the dialog: the panel stays open under it.
    if (event instanceof KeyboardEvent && event.key === 'Escape' && !dialog.open) {
      hide();
    }
  });

  (document.body ?? document.documentElement).append(host);
}
