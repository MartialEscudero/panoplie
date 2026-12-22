export interface RawEntry {
  layer: string;
  command: boolean;
  // As text: Chrome sorts the properties of the objects it receives from a page.
  json: string;
}

export interface RawRequest {
  url: string;
  time: number;
}

export interface RawConsent {
  type: string;
  byDefault: boolean | null;
  updated: boolean | null;
}

export interface RawDataLayer {
  url: string;
  // Tells two loads of the same address apart.
  loadedAt: number;
  hasLayer: boolean;
  entries: RawEntry[];
  containers: string[];
  consent: RawConsent[];
  scripts: string[];
  requests: RawRequest[];
  requestsFull: boolean;
  umamiIds: string[];
}

// Injected into the page: no imports and no outer variables.
export function collectDataLayer(): RawDataLayer {
  const page = window as unknown as Record<string, unknown>;
  const maxDepth = 12;
  const maxText = 5000;
  const maxValues = 3000;
  // Browsers keep this many requests by default, and forget the next ones.
  const maxRequests = 250;
  let remaining = maxValues;

  const describeElement = (element: Element): string => {
    const id = element.id === '' ? '' : `#${element.id}`;
    const classes = Array.from(element.classList, (name) => `.${name}`).join('');
    return `[<${element.tagName.toLowerCase()}${id}${classes}>]`;
  };
  // A pushed value can hold anything: functions, elements of the page, or itself.
  const copy = (value: unknown, parents: object[]): unknown => {
    remaining -= 1;
    if (remaining < 0) {
      return '[...]';
    }
    if (typeof value === 'string') {
      return value.length > maxText ? `${value.slice(0, maxText)}[...]` : value;
    }
    if (value === null || typeof value === 'boolean') {
      return value;
    }
    if (typeof value === 'number') {
      return Number.isFinite(value) ? value : `[${value}]`;
    }
    if (typeof value === 'function') {
      return '[function]';
    }
    if (typeof value !== 'object') {
      return `[${String(value)}]`;
    }
    if (parents.includes(value)) {
      return '[circular]';
    }
    if (parents.length >= maxDepth) {
      return '[...]';
    }
    try {
      if (value === window) {
        return '[window]';
      }
      if (value instanceof Element) {
        return describeElement(value);
      }
      if (value instanceof Node) {
        return `[${value.nodeName}]`;
      }
      if (value instanceof Date) {
        return String(value);
      }
      const path = [...parents, value];
      if (Array.isArray(value) || Object.prototype.toString.call(value) === '[object Arguments]') {
        const list = value as ArrayLike<unknown>;
        const items: unknown[] = [];
        for (let index = 0; index < list.length; index += 1) {
          if (remaining <= 0) {
            items.push('[...]');
            break;
          }
          items.push(copy(list[index], path));
        }
        return items;
      }
      const properties: [string, unknown][] = [];
      for (const key of Object.keys(value)) {
        if (remaining <= 0) {
          properties.push(['[...]', '[...]']);
          break;
        }
        const property = Object.getOwnPropertyDescriptor(value, key);
        // Calling a getter would run the code of the page.
        properties.push([key, property?.get ? '[getter]' : copy(property?.value, path)]);
      }
      return Object.fromEntries(properties);
    } catch (error: unknown) {
      return `[${String(error)}]`;
    }
  };
  const isObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null;
  const boolean = (value: unknown): boolean | null => (typeof value === 'boolean' ? value : null);

  const scripts = Array.from(document.scripts, (script) => script.src).filter((src) => src !== '');
  const layerNames = new Set(['dataLayer']);
  for (const src of scripts) {
    // Google Tag Manager can use another name, given in its address.
    const name = /\/(?:gtm\.js|gtag\/js)\?(?:.*&)?l=([^&]+)/.exec(src)?.[1];
    if (name !== undefined) {
      layerNames.add(name);
    }
  }
  const layers = Array.from(layerNames).flatMap((name) => {
    const items = page[name];
    return Array.isArray(items) ? [{ name, items: items as unknown[] }] : [];
  });

  const manager = page.google_tag_manager;
  const tagData = page.google_tag_data;
  const resources = performance.getEntriesByType('resource');
  const store = isObject(tagData) && isObject(tagData.ics) ? tagData.ics.entries : null;

  return {
    url: location.href,
    loadedAt: performance.timeOrigin,
    hasLayer: layers.length > 0,
    entries: layers.flatMap(({ name, items }) =>
      items.map((item) => {
        remaining = maxValues;
        return {
          layer: name,
          command: Object.prototype.toString.call(item) === '[object Arguments]',
          json: JSON.stringify(copy(item, [])),
        };
      }),
    ),
    containers: isObject(manager) ? Object.keys(manager) : [],
    consent: isObject(store)
      ? Object.entries(store).flatMap(([type, state]) =>
          isObject(state)
            ? [{ type, byDefault: boolean(state.default), updated: boolean(state.update) }]
            : [],
        )
      : [],
    scripts,
    requests: resources
      .map((entry) => ({ url: entry.name, time: entry.startTime }))
      .filter(({ url }) => url.startsWith('http')),
    requestsFull: resources.length >= maxRequests,
    umamiIds: Array.from(document.scripts, (script) => script.dataset.websiteId ?? '').filter(
      (id) => id !== '',
    ),
  };
}
