// finalUrl is null for a redirect to a site the extension cannot read.
export interface UrlCheck {
  url: string;
  code: number | null;
  finalUrl: string | null;
  error: string | null;
}

// Runs in the page for its own links, and in the panel for external ones: no imports and no outer variables.
export async function checkUrls(urls: string[], timeout: number): Promise<UrlCheck[]> {
  // Cookies are left out so that a link such as "log out" cannot end the user's session.
  const request = (url: string, method: string, redirect: RequestRedirect) =>
    fetch(url, {
      method,
      credentials: 'omit',
      redirect,
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout),
    });
  const describe = (error: unknown) =>
    error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  const checkOne = async (url: string): Promise<UrlCheck> => {
    try {
      let response = await request(url, 'HEAD', 'follow');
      // Some servers refuse HEAD requests: a GET tells whether the page exists.
      if (response.status === 405 || response.status === 501 || response.status === 403) {
        response = await request(url, 'GET', 'follow');
        await response.body?.cancel();
      }
      return { url, code: response.status, finalUrl: response.url || url, error: null };
    } catch (error) {
      const failure = { url, code: null, finalUrl: url, error: describe(error) };
      if (error instanceof DOMException && error.name === 'TimeoutError') {
        return failure;
      }
      // A redirect to a site we cannot read fails like a network error: a manual request tells them apart.
      const response = await request(url, 'HEAD', 'manual').catch(() => null);
      return response?.type === 'opaqueredirect'
        ? { url, code: null, finalUrl: null, error: null }
        : failure;
    }
  };
  const results: UrlCheck[] = [];
  let next = 0;
  const worker = async () => {
    while (next < urls.length) {
      const url = urls[next];
      next += 1;
      if (url !== undefined) {
        results.push(await checkOne(url));
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(6, urls.length) }, worker));
  return results;
}
