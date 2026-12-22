import { browser, type Browser } from 'wxt/browser';
import type { HeaderList } from './fetch';

export interface Hop {
  url: string;
  status: number;
  headers: HeaderList;
  location: string | null;
  internal: boolean;
}

// complete is false when the chain leaves for a site the extension may not read.
export interface Trace {
  url: string;
  hops: Hop[];
  complete: boolean;
  error: string | null;
}

const settleDelay = 3000;

export function canTrace(): boolean {
  return browser.webRequest?.onBeforeRedirect !== undefined;
}

function headerList(headers: Browser.webRequest.HttpHeader[] | undefined): HeaderList {
  return (headers ?? []).map((header) => [header.name.toLowerCase(), header.value ?? '']);
}

// The browser hides the steps of a redirect from fetch: the webRequest events show each of them.
export async function traceUrl(url: string, timeout: number): Promise<Trace> {
  const target = new URL(url).href;
  const hops: Hop[] = [];
  let requestId: string | null = null;
  let complete = false;
  let settle = () => {};
  const settled = new Promise<void>((resolve) => {
    settle = resolve;
  });
  const filter = { urls: ['<all_urls>'], tabId: -1 };

  const onBeforeRequest = (details: Browser.webRequest.OnBeforeRequestDetails): undefined => {
    if (requestId === null && details.url === target) {
      requestId = details.requestId;
    }
    return undefined;
  };
  const onBeforeRedirect = (details: Browser.webRequest.OnBeforeRedirectDetails) => {
    if (details.requestId === requestId) {
      const headers = headerList(details.responseHeaders);
      hops.push({
        url: details.url,
        status: details.statusCode,
        headers,
        location: details.redirectUrl,
        // Chrome marks the HTTPS upgrades it makes itself, without asking the server.
        internal:
          details.statusCode === 0 || headers.some(([name]) => name === 'non-authoritative-reason'),
      });
    }
  };
  const onHeadersReceived = (details: Browser.webRequest.OnHeadersReceivedDetails): undefined => {
    if (
      details.requestId === requestId &&
      (details.statusCode < 300 || details.statusCode >= 400)
    ) {
      hops.push({
        url: details.url,
        status: details.statusCode,
        headers: headerList(details.responseHeaders),
        location: null,
        internal: false,
      });
      complete = true;
    }
    return undefined;
  };
  const onEnd = (details: { requestId: string }) => {
    if (details.requestId === requestId) {
      settle();
    }
  };

  const events = browser.webRequest;
  events.onBeforeRequest.addListener(onBeforeRequest, filter);
  events.onBeforeRedirect.addListener(onBeforeRedirect, filter, ['responseHeaders']);
  events.onHeadersReceived.addListener(onHeadersReceived, filter, ['responseHeaders']);
  events.onCompleted.addListener(onEnd, filter);
  events.onErrorOccurred.addListener(onEnd, filter);
  let error: string | null = null;
  try {
    // Cookies are left out so that the request never acts as the signed-in user.
    const response = await fetch(target, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout),
    });
    await response.body?.cancel();
  } catch (reason) {
    error = reason instanceof Error ? `${reason.name}: ${reason.message}` : String(reason);
  }
  // The events arrive apart from the response: the trace waits for the last one, or gives up.
  await Promise.race([settled, new Promise((resolve) => setTimeout(resolve, settleDelay))]);
  events.onBeforeRequest.removeListener(onBeforeRequest);
  events.onBeforeRedirect.removeListener(onBeforeRedirect);
  events.onHeadersReceived.removeListener(onHeadersReceived);
  events.onCompleted.removeListener(onEnd);
  events.onErrorOccurred.removeListener(onEnd);
  return { url: target, hops, complete, error: complete ? null : error };
}
