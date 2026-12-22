import type { RawConsent, RawDataLayer, RawRequest } from './collect';

export interface Entry {
  layer: string;
  // Its place in its own layer: another layer can grow without changing it.
  number: number;
  command: boolean;
  value: unknown;
}

export type PageData = Omit<RawDataLayer, 'entries' | 'requests'> & {
  entries: Entry[];
  requests: string[];
};

export interface EntrySummary {
  kind: 'event' | 'command' | 'variables';
  title: string;
}

export interface Hit {
  // Without a name, the hit groups several events, sent out of its address.
  event: string | null;
  measurementId: string;
  content: Record<string, unknown>;
}

export interface Tag {
  name: string;
  ids: string[];
}

export interface Consent extends RawConsent {
  // Null when it depends on the region of the visitor.
  granted: boolean | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// A page can empty its list of requests: those already seen are kept.
export function followPage(previous: RawDataLayer, next: RawDataLayer): RawDataLayer {
  const key = ({ url, time }: RawRequest) => `${time} ${url}`;
  const seen = new Set(previous.requests.map(key));
  return {
    ...next,
    requests: [...previous.requests, ...next.requests.filter((request) => !seen.has(key(request)))],
    requestsFull: previous.requestsFull || next.requestsFull,
  };
}

export function readPage(raw: RawDataLayer): PageData {
  const counts = new Map<string, number>();
  return {
    ...raw,
    entries: raw.entries.map(({ layer, command, json }) => {
      const number = (counts.get(layer) ?? 0) + 1;
      counts.set(layer, number);
      return { layer, number, command, value: JSON.parse(json) as unknown };
    }),
    requests: raw.requests.map(({ url }) => url),
  };
}

export function summarizeEntry({ command, value }: Pick<Entry, 'command' | 'value'>): EntrySummary {
  if (command && Array.isArray(value)) {
    // The second word of gtag('js') is only a date.
    const words = value
      .slice(0, value[0] === 'js' ? 1 : 2)
      .filter((item) => typeof item === 'string');
    return { kind: 'command', title: words.join(' ') };
  }
  if (!isRecord(value)) {
    return { kind: 'variables', title: JSON.stringify(value) };
  }
  if (typeof value.event === 'string' && value.event !== '') {
    return { kind: 'event', title: value.event };
  }
  const names = Object.keys(value).filter((name) => name !== 'gtm.uniqueEventId');
  return { kind: 'variables', title: names.length > 0 ? names.join(', ') : '{}' };
}

const itemFields: Record<string, string> = {
  id: 'item_id',
  nm: 'item_name',
  br: 'item_brand',
  ca: 'item_category',
  c2: 'item_category2',
  c3: 'item_category3',
  c4: 'item_category4',
  c5: 'item_category5',
  va: 'item_variant',
  pr: 'price',
  qt: 'quantity',
  cp: 'coupon',
  ds: 'discount',
  lp: 'index',
  ln: 'item_list_name',
  li: 'item_list_id',
  af: 'affiliation',
};

function parseItem(text: string): Record<string, string> {
  return Object.fromEntries(
    text.split('~').map((field) => {
      const code = field.slice(0, 2);
      return [itemFields[code] ?? code, field.slice(2)];
    }),
  );
}

export function parseHit(address: string): Hit | null {
  const { hostname, pathname, searchParams } = new URL(address);
  const measurementId = searchParams.get('tid');
  // DoubleClick receives a copy of some hits, without their events.
  if (
    !pathname.endsWith('/g/collect') ||
    measurementId === null ||
    hostname.endsWith('.doubleclick.net')
  ) {
    return null;
  }
  const parameters: [string, unknown][] = [];
  const userProperties: [string, unknown][] = [];
  const items: Record<string, string>[] = [];
  const others: [string, unknown][] = [];
  for (const [name, value] of searchParams) {
    if (name.startsWith('ep.')) {
      parameters.push([name.slice(3), value]);
    } else if (name.startsWith('epn.')) {
      parameters.push([name.slice(4), Number(value)]);
    } else if (name.startsWith('up.')) {
      userProperties.push([name.slice(3), value]);
    } else if (name.startsWith('upn.')) {
      userProperties.push([name.slice(4), Number(value)]);
    } else if (/^pr\d+$/.test(name)) {
      items.push(parseItem(value));
    } else if (name !== 'en' && name !== 'tid') {
      others.push([name, value]);
    }
  }
  return {
    event: searchParams.get('en'),
    measurementId,
    content: {
      ...(parameters.length > 0 && { parameters: Object.fromEntries(parameters) }),
      ...(items.length > 0 && { items }),
      ...(userProperties.length > 0 && { user_properties: Object.fromEntries(userProperties) }),
      request: Object.fromEntries(others),
    },
  };
}

export function findHits(requests: string[]): Hit[] {
  return requests.map(parseHit).filter((hit) => hit !== null);
}

const googleTags: [string, string][] = [
  ['GTM-', 'Google Tag Manager'],
  ['G-', 'Google Analytics 4'],
  ['GT-', 'Google tag'],
  ['AW-', 'Google Ads'],
  ['DC-', 'Google Campaign Manager'],
  ['UA-', 'Universal Analytics'],
];

interface TagRule {
  name: string;
  hosts?: string[];
  path?: RegExp;
  id?: RegExp;
}

const tagRules: TagRule[] = [
  { name: 'Matomo', path: /\/(?:matomo|piwik)\.(?:js|php)$/, id: /[?&]idsite=(\d+)/ },
  {
    name: 'Meta Pixel',
    hosts: ['connect.facebook.net', 'facebook.com'],
    path: /^\/(?:signals\/config\/|tr\/?$|\w+\/fbevents\.js$)/,
    id: /\/signals\/config\/(\d+)|[?&]id=(\d+)/,
  },
  { name: 'TikTok Pixel', hosts: ['analytics.tiktok.com'], id: /[?&]sdkid=(\w+)/ },
  {
    name: 'LinkedIn Insight',
    hosts: ['snap.licdn.com', 'px.ads.linkedin.com'],
    id: /[?&]pid=(\d+)/,
  },
  { name: 'Microsoft Ads', hosts: ['bat.bing.com', 'bat.bing.net'], id: /[?&]ti=(\d+)/ },
  { name: 'Microsoft Clarity', hosts: ['clarity.ms'], id: /\/tag\/(?:uet\/)?(\w+)/ },
  {
    name: 'Pinterest',
    hosts: ['ct.pinterest.com', 's.pinimg.com'],
    path: /^\/(?:ct|v3)\//,
    id: /[?&]tid=(\d+)/,
  },
  { name: 'Snapchat Pixel', hosts: ['sc-static.net'], path: /^\/scevent/ },
  { name: 'X Pixel', hosts: ['static.ads-twitter.com'] },
  { name: 'Hotjar', hosts: ['static.hotjar.com'], id: /\/hotjar-(\d+)/ },
  { name: 'HubSpot', hosts: ['js.hs-scripts.com'], id: /\/(\d+)\.js/ },
  { name: 'Segment', hosts: ['cdn.segment.com'], id: /\/analytics\.js\/v1\/(\w+)/ },
  { name: 'Adobe Experience Platform', hosts: ['assets.adobedtm.com'] },
  { name: 'Piano Analytics', hosts: ['tag.aticdn.net'] },
  { name: 'Plausible', hosts: ['plausible.io'], path: /^\/js\// },
];

function matchesRule(rule: TagRule, { hostname, pathname }: URL): boolean {
  const { hosts, path } = rule;
  return (
    (hosts === undefined ||
      hosts.some((host) => hostname === host || hostname.endsWith(`.${host}`))) &&
    (path === undefined || path.test(pathname))
  );
}

export function findTags(page: PageData): Tag[] {
  const addresses = [...page.scripts, ...page.requests];
  const googleIds = new Set([
    ...page.containers,
    ...addresses.map((url) => /\/(?:gtm\.js|gtag\/js)\?(?:.*&)?id=([\w-]+)/.exec(url)?.[1] ?? ''),
    ...page.entries.map(({ command, value }) =>
      command && Array.isArray(value) && value[0] === 'config' ? String(value[1]) : '',
    ),
    ...findHits(page.requests).map((hit) => hit.measurementId),
  ]);
  const google = googleTags.map(([prefix, name]) => ({
    name,
    ids: [...googleIds].filter((id) => id.startsWith(prefix)),
  }));

  // A script can have an invalid address.
  const urls = addresses.flatMap((address) => URL.parse(address) ?? []);
  const others = tagRules.flatMap((rule) => {
    const found = urls.filter((url) => matchesRule(rule, url));
    const ids = found.flatMap((url) => rule.id?.exec(url.href)?.slice(1) ?? []);
    return found.length > 0
      ? [{ name: rule.name, ids: [...new Set(ids.filter((id) => id !== undefined))] }]
      : [];
  });

  return [
    ...google.filter((tag) => tag.ids.length > 0),
    ...others,
    ...(page.umamiIds.length > 0 ? [{ name: 'Umami', ids: [...new Set(page.umamiIds)] }] : []),
  ];
}

export function readConsent(page: PageData): Consent[] {
  const states = new Map<string, RawConsent>();
  const regional = new Set<string>();
  for (const { command, value } of page.entries) {
    if (!command || !Array.isArray(value) || value[0] !== 'consent' || !isRecord(value[2])) {
      continue;
    }
    for (const [type, choice] of Object.entries(value[2])) {
      if (choice !== 'granted' && choice !== 'denied') {
        continue;
      }
      const state = states.get(type) ?? { type, byDefault: null, updated: null };
      if (value[2].region !== undefined) {
        // The region of the visitor is unknown: this choice may not apply to them.
        regional.add(type);
        states.set(type, state);
        continue;
      }
      const field = value[1] === 'update' ? 'updated' : 'byDefault';
      states.set(type, { ...state, [field]: choice === 'granted' });
    }
  }
  // What the Google tag has understood wins: it knows the region and the choices made without gtag.
  for (const state of page.consent) {
    if (state.byDefault !== null || state.updated !== null) {
      states.set(state.type, state);
      regional.delete(state.type);
    }
  }
  return [...states.values()].map((state) => {
    const byDefault = regional.has(state.type) ? null : state.byDefault;
    return { ...state, byDefault, granted: state.updated ?? byDefault };
  });
}
