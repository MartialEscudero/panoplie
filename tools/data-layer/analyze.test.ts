import { describe, expect, it } from 'vitest';
import {
  findHits,
  findTags,
  followPage,
  parseHit,
  readConsent,
  readPage,
  summarizeEntry,
  type Entry,
  type PageData,
} from './analyze';
import type { RawDataLayer } from './collect';

function page(values: Partial<PageData>): PageData {
  return {
    url: 'https://example.com/',
    loadedAt: 0,
    hasLayer: true,
    entries: [],
    containers: [],
    consent: [],
    scripts: [],
    requests: [],
    requestsFull: false,
    umamiIds: [],
    ...values,
  };
}

function raw(values: Partial<RawDataLayer>): RawDataLayer {
  return { ...page({}), entries: [], requests: [], ...values };
}

function push(value: unknown): Entry {
  return { layer: 'dataLayer', number: 1, command: false, value };
}

function gtag(...value: unknown[]): Entry {
  return { layer: 'dataLayer', number: 1, command: true, value };
}

describe('readPage', () => {
  it('keeps the order of the properties', () => {
    const json = '{"event":"view_item","currency":"EUR"}';
    const { entries } = readPage(raw({ entries: [{ layer: 'dataLayer', command: false, json }] }));
    expect(JSON.stringify(entries[0]?.value)).toBe(json);
  });

  it('numbers each layer on its own', () => {
    const entry = (layer: string) => ({ layer, command: false, json: '{}' });
    const { entries } = readPage(
      raw({ entries: [entry('dataLayer'), entry('dataLayer'), entry('other')] }),
    );
    expect(entries.map(({ layer, number }) => `${layer} ${number}`)).toEqual([
      'dataLayer 1',
      'dataLayer 2',
      'other 1',
    ]);
  });
});

describe('followPage', () => {
  it('keeps the requests that the page has emptied, once each', () => {
    const first = { url: 'https://example.com/g/collect?tid=G-A', time: 10 };
    const again = { ...first, time: 20 };
    const before = raw({ requests: [first], requestsFull: true });
    const after = followPage(before, raw({ requests: [first, again] }));
    expect(after.requests).toEqual([first, again]);
    expect(followPage(after, raw({}))).toEqual({ ...after });
  });
});

describe('summarizeEntry', () => {
  it('names an event, a gtag command and plain variables', () => {
    expect(summarizeEntry(push({ event: 'view_item', ecommerce: {} }))).toEqual({
      kind: 'event',
      title: 'view_item',
    });
    expect(summarizeEntry(gtag('consent', 'default', {}))).toEqual({
      kind: 'command',
      title: 'consent default',
    });
    expect(summarizeEntry(gtag('js', 'Tue Dec 22 2026')).title).toBe('js');
    expect(summarizeEntry(push({ pageType: 'product', user: {}, 'gtm.uniqueEventId': 4 }))).toEqual(
      { kind: 'variables', title: 'pageType, user' },
    );
  });

  it('accepts anything that a site can push', () => {
    expect(summarizeEntry(push('[function]')).title).toBe('"[function]"');
    expect(summarizeEntry(push(null)).title).toBe('null');
    expect(summarizeEntry(push({})).title).toBe('{}');
    expect(summarizeEntry(push({ event: 3 })).title).toBe('event');
  });
});

describe('parseHit', () => {
  const base = 'https://region1.google-analytics.com/g/collect?v=2&tid=G-ABC';

  it('sorts the parameters, the items and the rest', () => {
    const hit = parseHit(
      `${base}&en=view_item&ep.brand=Exemple&epn.value=129.9&up.plan=pro&cu=EUR&pr1=idSKU-1~nmLampe%20bleue~pr129.9~k0color`,
    );
    expect(hit).toEqual({
      event: 'view_item',
      measurementId: 'G-ABC',
      content: {
        parameters: { brand: 'Exemple', value: 129.9 },
        items: [{ item_id: 'SKU-1', item_name: 'Lampe bleue', price: '129.9', k0: 'color' }],
        user_properties: { plan: 'pro' },
        request: { v: '2', cu: 'EUR' },
      },
    });
  });

  it('keeps a batched hit without an event name', () => {
    expect(parseHit(base)?.event).toBeNull();
  });

  it('reads a hit sent to the server of the site, and ignores the other requests', () => {
    expect(
      findHits([
        'https://data.example.com/metrics/g/collect?tid=G-ABC&en=scroll',
        'https://stats.g.doubleclick.net/g/collect?tid=G-ABC',
        'https://example.com/g/collect',
        'https://example.com/style.css',
      ]).map((hit) => hit.event),
    ).toEqual(['scroll']);
  });
});

describe('findTags', () => {
  it('gathers the Google ids from every source, once each', () => {
    const tags = findTags(
      page({
        containers: ['GTM-ABC', 'G-ONE', 'dataLayer'],
        scripts: [
          'https://www.googletagmanager.com/gtm.js?id=GTM-ABC',
          'https://www.googletagmanager.com/gtag/js?l=layer&id=AW-1',
        ],
        entries: [gtag('config', 'G-TWO')],
        requests: ['https://www.google-analytics.com/g/collect?tid=G-ONE'],
      }),
    );
    expect(tags).toEqual([
      { name: 'Google Tag Manager', ids: ['GTM-ABC'] },
      { name: 'Google Analytics 4', ids: ['G-ONE', 'G-TWO'] },
      { name: 'Google Ads', ids: ['AW-1'] },
    ]);
  });

  it('finds the other tags and their ids', () => {
    const tags = findTags(
      page({
        scripts: ['https://stats.example.com/matomo.js', 'https://static.ads-twitter.com/uwt.js'],
        requests: [
          'https://stats.example.com/matomo.php?idsite=7&rec=1',
          'https://connect.facebook.net/signals/config/123?v=2',
          'https://www.facebook.com/tr/?id=123&ev=PageView',
        ],
        umamiIds: ['abc'],
      }),
    );
    expect(tags).toEqual([
      { name: 'Matomo', ids: ['7'] },
      { name: 'Meta Pixel', ids: ['123'] },
      { name: 'X Pixel', ids: [] },
      { name: 'Umami', ids: ['abc'] },
    ]);
  });

  it('ignores a script with an invalid address', () => {
    expect(findTags(page({ scripts: ['http://'] }))).toEqual([]);
  });

  it('does not take a share button or an address in a parameter for a tag', () => {
    expect(
      findTags(
        page({
          scripts: ['https://connect.facebook.net/fr_FR/sdk.js'],
          requests: ['https://example.com/?next=https://bat.bing.com/bat.js'],
        }),
      ),
    ).toEqual([]);
  });
});

describe('readConsent', () => {
  it('follows the default choice, then the update', () => {
    expect(
      readConsent(
        page({
          entries: [
            gtag('consent', 'default', { ad_storage: 'denied', analytics_storage: 'denied' }),
            gtag('consent', 'update', { analytics_storage: 'granted', wait_for_update: 500 }),
          ],
        }),
      ),
    ).toEqual([
      { type: 'ad_storage', byDefault: false, updated: null, granted: false },
      { type: 'analytics_storage', byDefault: false, updated: true, granted: true },
    ]);
  });

  it('does not guess a choice that depends on the region', () => {
    const commands = [
      gtag('consent', 'default', { ad_storage: 'granted', analytics_storage: 'granted' }),
      gtag('consent', 'default', { ad_storage: 'denied', region: ['FR'] }),
    ];
    const granted = (entries: Entry[]) =>
      readConsent(page({ entries })).map((state) => `${state.type} ${state.granted}`);
    expect(granted(commands)).toEqual(['ad_storage null', 'analytics_storage true']);
    expect(granted([...commands, gtag('consent', 'update', { ad_storage: 'denied' })])).toEqual([
      'ad_storage false',
      'analytics_storage true',
    ]);
  });

  it('trusts the Google tag over the commands', () => {
    expect(
      readConsent(
        page({
          entries: [gtag('consent', 'default', { ad_storage: 'denied', region: ['FR'] })],
          consent: [
            { type: 'ad_storage', byDefault: true, updated: null },
            { type: 'ad_user_data', byDefault: null, updated: null },
          ],
        }),
      ),
    ).toEqual([{ type: 'ad_storage', byDefault: true, updated: null, granted: true }]);
  });
});
