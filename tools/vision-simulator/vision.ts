import { browser } from 'wxt/browser';
import { runInTab } from '@/utils/active-tab';
import { announcePageEffects } from '@/utils/page-effects-event';

export const simulations = [
  'protanopia',
  'deuteranopia',
  'tritanopia',
  'achromatopsia',
  'blurredVision',
] as const;
export type Simulation = (typeof simulations)[number];

export interface VisionFilter {
  kind: 'matrix' | 'blur';
  values: string;
}

// Machado, Oliveira and Fernandes (2009) matrices at full severity, applied in linear RGB.
export const visionFilters: Record<Simulation, VisionFilter> = {
  protanopia: {
    kind: 'matrix',
    values:
      '0.152286 1.052583 -0.204868 0 0 0.114503 0.786281 0.099216 0 0 -0.003882 -0.048116 1.051998 0 0 0 0 0 1 0',
  },
  deuteranopia: {
    kind: 'matrix',
    values:
      '0.367322 0.860646 -0.227968 0 0 0.280085 0.672501 0.047413 0 0 -0.011820 0.042940 0.968881 0 0 0 0 0 1 0',
  },
  tritanopia: {
    kind: 'matrix',
    values:
      '1.255528 -0.076749 -0.178779 0 0 -0.078411 0.930809 0.147602 0 0 0.004733 0.691367 0.303900 0 0 0 0 0 1 0',
  },
  achromatopsia: {
    kind: 'matrix',
    values: '0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0.2126 0.7152 0.0722 0 0 0 0 0 1 0',
  },
  blurredVision: { kind: 'blur', values: '3' },
};

// A user style sheet beats every page style, even an !important filter on the root.
// Firefox ignores an SVG filter on the root element: there it goes on each element of the body.
const filtersChildren = import.meta.env.BROWSER === 'firefox';
// The page background is not a child of the body: a filtered layer in the body shows it instead.
const filterCss = filtersChildren
  ? 'body > * { filter: url("#panoplie-vision-filter") !important; } html, body { background: transparent !important; }'
  : 'html { filter: url("#panoplie-vision-filter") !important; }';

export function isSimulation(value: unknown): value is Simulation {
  return simulations.some((simulation) => simulation === value);
}

// Injected into the page: no imports and no outer variables.
export function readSimulation(): string | null {
  return (
    document.querySelector('svg[data-panoplie-vision]')?.getAttribute('data-panoplie-vision') ??
    null
  );
}

// Injected into the page: no imports and no outer variables.
function setFilterElement(
  name: string | null,
  filter: VisionFilter | null,
  withBackground: boolean,
): void {
  document.querySelector('svg[data-panoplie-vision]')?.remove();
  if (name === null || filter === null) {
    document.querySelector('[data-panoplie-vision-background]')?.remove();
    return;
  }
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('data-panoplie-vision', name);
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.cssText = 'position: absolute; width: 0; height: 0; overflow: hidden;';
  const element = document.createElementNS(namespace, 'filter');
  element.id = 'panoplie-vision-filter';
  element.setAttribute('color-interpolation-filters', 'linearRGB');
  const effect = document.createElementNS(
    namespace,
    filter.kind === 'matrix' ? 'feColorMatrix' : 'feGaussianBlur',
  );
  if (filter.kind === 'matrix') {
    effect.setAttribute('type', 'matrix');
    effect.setAttribute('values', filter.values);
  } else {
    effect.setAttribute('stdDeviation', filter.values);
  }
  element.append(effect);
  svg.append(element);
  document.documentElement.append(svg);

  // Copied before the style sheet clears the page background, then kept from one simulation to the next.
  if (
    !withBackground ||
    document.body === null ||
    document.querySelector('[data-panoplie-vision-background]') !== null
  ) {
    return;
  }
  const root = getComputedStyle(document.documentElement);
  const source =
    root.backgroundColor === 'rgba(0, 0, 0, 0)' && root.backgroundImage === 'none'
      ? getComputedStyle(document.body)
      : root;
  const layer = document.createElement('div');
  layer.setAttribute('data-panoplie-vision-background', '');
  layer.setAttribute('data-panoplie-ui', '');
  layer.setAttribute('aria-hidden', 'true');
  layer.inert = true;
  layer.style.cssText =
    'display: block !important; position: fixed !important; inset: 0 !important; margin: 0 !important; z-index: -2147483648 !important; pointer-events: none !important;';
  for (const property of [
    'background-color',
    'background-image',
    'background-repeat',
    'background-position',
    'background-size',
  ]) {
    layer.style.setProperty(property, source.getPropertyValue(property), 'important');
  }
  document.body.append(layer);
}

let pendingChange = Promise.resolve();

// Changes run one after the other: two overlapping ones would both see no filter and insert it twice.
export function setSimulation(tabId: number, simulation: Simulation | null): Promise<void> {
  const change = pendingChange.then(() => applySimulation(tabId, simulation));
  // The next change waits for this one, failed or not: the caller gets the error through change.
  pendingChange = change.catch(() => undefined);
  return change;
}

async function applySimulation(tabId: number, simulation: Simulation | null): Promise<void> {
  const previous = await runInTab(tabId, readSimulation, []);
  await runInTab(tabId, setFilterElement, [
    simulation,
    simulation === null ? null : visionFilters[simulation],
    filtersChildren,
  ]);
  const injection = { target: { tabId }, css: filterCss, origin: 'USER' } as const;
  if (previous === null && simulation !== null) {
    await browser.scripting.insertCSS(injection);
  }
  if (previous !== null && simulation === null) {
    await browser.scripting.removeCSS(injection);
  }
  announcePageEffects();
}
