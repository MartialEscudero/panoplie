import { storage } from 'wxt/utils/storage';

export interface GridOptions {
  columns: number;
  gutter: number;
  margin: number;
  // 0 when the columns use the whole width of the window.
  maxWidth: number;
}

export const defaultGrid: GridOptions = { columns: 12, gutter: 24, margin: 24, maxWidth: 1200 };

export const gridOptions = storage.defineItem<GridOptions>('local:grid', {
  fallback: defaultGrid,
});

// Injected into the page: no imports and no outer variables.
export function isGridShown(): boolean {
  return document.querySelector('[data-panoplie-grid]') !== null;
}

// Injected into the page: no imports and no outer variables.
export function hideGrid(): void {
  document.querySelector('[data-panoplie-grid]')?.remove();
}

// Injected into the page: no imports and no outer variables.
export function showGrid(options: GridOptions, color: string): void {
  if (!/^#[0-9a-f]{6}$/i.test(color)) {
    throw new Error(`Invalid overlay color "${color}".`);
  }
  document.querySelector('[data-panoplie-grid]')?.remove();
  // A visual aid: out of the accessibility tree, never takes focus or clicks.
  const host = document.createElement('div');
  host.setAttribute('data-panoplie-grid', '');
  host.setAttribute('aria-hidden', 'true');
  host.inert = true;
  host.style.cssText =
    'all: initial; position: fixed; inset: 0; z-index: 2147483646; pointer-events: none;';
  const shadow = host.attachShadow({ mode: 'closed' });
  const columns = document.createElement('div');
  const available = `100% - ${2 * options.margin}px`;
  const width =
    options.maxWidth === 0 ? `calc(${available})` : `min(${available}, ${options.maxWidth}px)`;
  // Inline styles set through the CSSOM: the page's Content Security Policy can block a <style> element.
  columns.style.cssText = `display: grid; grid-template-columns: repeat(${options.columns}, minmax(0, 1fr)); column-gap: ${options.gutter}px; width: ${width}; height: 100%; margin: 0 auto;`;
  for (let index = 0; index < options.columns; index += 1) {
    const column = document.createElement('div');
    column.style.cssText = `box-sizing: border-box; border: solid ${color}80; border-width: 0 1px; background: ${color}26;`;
    columns.append(column);
  }
  shadow.append(columns);
  document.documentElement.append(host);
}
