export type HeaderList = [string, string][];

export interface RawHeaders {
  url: string;
  status: number | null;
  finalUrl: string;
  headers: HeaderList;
  error: string | null;
}

// Injected into the page: no imports and no outer variables.
export async function fetchPageHeaders(timeout: number): Promise<RawHeaders | null> {
  if (location.protocol !== 'http:' && location.protocol !== 'https:') {
    return null;
  }
  const url = location.href;
  try {
    // Cookies are left out so that the request never acts as the signed-in user.
    const response = await fetch(url, {
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(timeout),
    });
    await response.body?.cancel();
    return {
      url,
      status: response.status,
      finalUrl: response.url || url,
      headers: [...response.headers],
      error: null,
    };
  } catch (error) {
    return {
      url,
      status: null,
      finalUrl: url,
      headers: [],
      error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };
  }
}
