export const nativeFocusableSelector =
  'a[href], area[href], button, input, select, textarea, iframe, summary, audio[controls], video[controls]';

export const focusableSelector = `${nativeFocusableSelector}, [contenteditable], [tabindex]`;

export interface RawFocusable {
  domIndex: number;
  element: string;
  name: string;
  tabIndex: number;
  ariaHidden: boolean;
  invisible: boolean;
}

// Injected into the page: no imports and no outer variables.
export function collectFocusables(selector: string, nativeSelector: string): RawFocusable[] {
  const clean = (text: string | null | undefined): string =>
    (text ?? '').replace(/\s+/g, ' ').trim();

  function labelText(element: Element): string {
    if (
      !(element instanceof HTMLInputElement) &&
      !(element instanceof HTMLSelectElement) &&
      !(element instanceof HTMLTextAreaElement) &&
      !(element instanceof HTMLButtonElement)
    ) {
      return '';
    }
    return clean(
      Array.from(element.labels ?? [])
        .map((label) => label.textContent)
        .join(' '),
    );
  }

  function contentText(element: Element): string {
    const isField =
      element instanceof HTMLInputElement ||
      element instanceof HTMLSelectElement ||
      element instanceof HTMLTextAreaElement;
    if (isField) {
      return '';
    }
    const childLabels = Array.from(element.querySelectorAll('img[alt], [aria-label]')).map(
      (child) => child.getAttribute('aria-label') ?? child.getAttribute('alt'),
    );
    // A focusable container (an editor, a whole card) can hold the text of a large part of the page.
    const text = (element.textContent ?? '').slice(0, 1000);
    return clean([text, ...childLabels].join(' '));
  }

  function accessibleName(element: Element): string {
    const labelledBy = clean(
      (element.getAttribute('aria-labelledby') ?? '')
        .split(/\s+/)
        .filter((id) => id !== '')
        .map((id) => document.getElementById(id)?.textContent ?? '')
        .join(' '),
    );
    if (labelledBy !== '') {
      return labelledBy;
    }
    const ariaLabel = clean(element.getAttribute('aria-label'));
    if (ariaLabel !== '') {
      return ariaLabel;
    }
    if (element instanceof HTMLAreaElement) {
      return clean(element.alt) || clean(element.title);
    }
    if (element instanceof HTMLInputElement && element.type === 'image') {
      return clean(element.alt) || clean(element.title);
    }
    if (element instanceof HTMLInputElement && ['submit', 'reset'].includes(element.type)) {
      // Browsers give these buttons a default label, such as "Submit", when value is empty.
      return clean(element.value) || element.type;
    }
    if (element instanceof HTMLInputElement && element.type === 'button') {
      return clean(element.value);
    }
    return (
      labelText(element) ||
      contentText(element) ||
      clean(element.getAttribute('title')) ||
      clean(element.getAttribute('placeholder'))
    );
  }

  function isSequentiallyFocusable(element: Element): boolean {
    if (element.matches(':disabled') || element.closest('[inert]') !== null) {
      return false;
    }
    if (element instanceof HTMLInputElement && element.type === 'hidden') {
      return false;
    }
    if (
      element.tagName === 'SUMMARY' &&
      element.parentElement?.querySelector(':scope > summary') !== element
    ) {
      return false;
    }
    const tabindex = Number.parseInt(element.getAttribute('tabindex') ?? '', 10);
    if (Number.isInteger(tabindex)) {
      return tabindex >= 0;
    }
    return (
      element.matches(nativeSelector) ||
      (element instanceof HTMLElement &&
        element.isContentEditable &&
        element.parentElement?.isContentEditable !== true)
    );
  }

  function isRendered(element: Element): boolean {
    return typeof element.checkVisibility === 'function'
      ? element.checkVisibility({ visibilityProperty: true })
      : element.getClientRects().length > 0;
  }

  // An area has no box of its own: the image that uses its map gives its position and visibility.
  function boxOf(element: Element): Element | null {
    if (!(element instanceof HTMLAreaElement)) {
      return element;
    }
    const map = element.closest('map');
    const name = map?.name || map?.id;
    return name ? document.querySelector(`img[usemap="#${CSS.escape(name)}"]`) : null;
  }

  // Browsers stop on one radio button per group: the checked one, or else the first.
  const radioStops = new Map<HTMLFormElement | null, Map<string, HTMLInputElement>>();
  document.querySelectorAll('input[type="radio"]').forEach((radio) => {
    if (
      !(radio instanceof HTMLInputElement) ||
      radio.name === '' ||
      !isSequentiallyFocusable(radio) ||
      !isRendered(radio)
    ) {
      return;
    }
    const groups = radioStops.get(radio.form) ?? new Map<string, HTMLInputElement>();
    radioStops.set(radio.form, groups);
    if (!groups.has(radio.name) || (radio.checked && !groups.get(radio.name)?.checked)) {
      groups.set(radio.name, radio);
    }
  });
  function isSkippedRadio(element: Element): boolean {
    if (!(element instanceof HTMLInputElement) || element.type !== 'radio' || element.name === '') {
      return false;
    }
    const stop = radioStops.get(element.form)?.get(element.name);
    return stop !== undefined && stop !== element;
  }

  function describe(element: Element): string {
    const tag = element.tagName.toLowerCase();
    if (element instanceof HTMLInputElement) {
      return `input[type=${element.type}]`;
    }
    const tabindex = element.getAttribute('tabindex');
    return tabindex !== null && !element.matches(nativeSelector)
      ? `${tag}[tabindex=${tabindex}]`
      : tag;
  }

  const focusables: RawFocusable[] = [];
  document.querySelectorAll(selector).forEach((element, domIndex) => {
    if (!(element instanceof HTMLElement || element instanceof SVGElement)) {
      return;
    }
    if (!isSequentiallyFocusable(element) || isSkippedRadio(element)) {
      return;
    }
    const box = boxOf(element);
    if (!box || !isRendered(box)) {
      return;
    }
    const rect = box.getBoundingClientRect();
    const transparent =
      typeof box.checkVisibility === 'function' && !box.checkVisibility({ opacityProperty: true });
    const offScreen = rect.right + window.scrollX <= 0 || rect.bottom + window.scrollY <= 0;
    focusables.push({
      domIndex,
      element: describe(element),
      name: accessibleName(element),
      tabIndex: element.tabIndex,
      ariaHidden: element.closest('[aria-hidden="true"]') !== null,
      invisible: transparent || offScreen || (rect.width <= 1 && rect.height <= 1),
    });
  });
  return focusables;
}
