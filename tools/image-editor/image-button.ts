import { askBackground } from '@/utils/ask-background';
import { editButtonSetupRequest, editImageRequest } from '@/utils/editor-messages';
import { fileName } from '@/utils/file-name';
import type { Theme } from '@/utils/preferences';
import { svgIcon } from '@/utils/svg-icon';
import { readDataUrl } from './read-data-url';

const hostName = 'panoplie-image-edit';

export interface EditButtonSetup {
  label: string;
  theme: Theme;
  colors: { light: string; dark: string };
  aboveInfo: boolean;
}

function styles({ colors }: EditButtonSetup): string {
  return `
.image-edit {${colors.light}
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 0.5rem;
  font: 0.875rem/1.45 system-ui, sans-serif;
}
.image-edit--dark {${colors.dark}
}
@media (prefers-color-scheme: dark) {
  .image-edit--system {${colors.dark}
  }
}
.image-edit__button {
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
.image-edit__button:hover {
  background: var(--accent);
}
.image-edit__button:focus-visible {
  outline: 0.1875rem solid var(--accent);
  outline-offset: 0.125rem;
}
.image-edit__icon {
  width: 1.375rem;
  height: 1.375rem;
}
.image-edit__error {
  box-sizing: border-box;
  max-width: min(22rem, calc(100vw - 6rem));
  margin: 0;
  padding: 0.625rem 0.75rem;
  border: 0.0625rem solid var(--border);
  border-radius: 0.5rem;
  background: var(--background);
  color: var(--error);
  overflow-wrap: anywhere;
}
.image-edit__error:empty {
  display: none;
}`;
}

const brush = [
  'm14.622 17.897-10.68-2.913',
  'M18.376 2.622a1 1 0 1 1 3.002 3.002L17.36 9.643a.5.5 0 0 0 0 .707l.944.944a2.41 2.41 0 0 1 0 3.408l-.944.944a.5.5 0 0 1-.707 0L8.354 7.348a.5.5 0 0 1 0-.707l.944-.944a2.41 2.41 0 0 1 3.408 0l.944.944a.5.5 0 0 0 .707 0z',
  'M9 8c-1.804 2.71-3.97 3.46-6.583 3.948a.507.507 0 0 0-.302.819l7.32 8.883a1 1 0 0 0 1.185.204C12.735 20.405 16 16.792 16 15',
];

async function imageSource(): Promise<string> {
  // Chrome forbids the page of a local file to read it back: the editor reads it from its address.
  if (location.protocol === 'file:' && !import.meta.env.FIREFOX) {
    return location.href;
  }
  // The browser has just downloaded the image to display it: the cache usually answers.
  const response = await fetch(location.href, { cache: 'force-cache' });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  return readDataUrl(await response.blob());
}

export async function showEditButton(): Promise<void> {
  if (!document.contentType.startsWith('image/') || document.querySelector(hostName) !== null) {
    return;
  }
  const setup = await askBackground<EditButtonSetup>(editButtonSetupRequest);

  const host = document.createElement(hostName);
  host.style.cssText = `all: initial; position: fixed; right: 1rem; bottom: ${setup.aboveInfo ? 4.25 : 1}rem; z-index: 2147483646;`;
  const shadow = host.attachShadow({ mode: 'closed' });
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(styles(setup));
  shadow.adoptedStyleSheets = [sheet];

  const root = document.createElement('div');
  root.className = `image-edit image-edit--${setup.theme}`;
  const error = document.createElement('p');
  error.className = 'image-edit__error';
  error.setAttribute('role', 'alert');
  const button = document.createElement('button');
  button.className = 'image-edit__button';
  button.type = 'button';
  button.title = setup.label;
  button.setAttribute('aria-label', setup.label);
  button.append(svgIcon('image-edit__icon', brush));
  button.addEventListener('click', () => {
    error.textContent = '';
    button.disabled = true;
    imageSource()
      .then((source) => askBackground(editImageRequest(fileName(location.href), source)))
      .catch((reason: unknown) => {
        error.textContent = reason instanceof Error ? reason.message : String(reason);
      })
      .finally(() => {
        button.disabled = false;
      });
  });
  root.append(error, button);
  shadow.append(root);
  (document.body ?? document.documentElement).append(host);
}
