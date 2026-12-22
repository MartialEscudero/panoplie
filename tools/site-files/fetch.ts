export interface FetchedFile {
  url: string;
  code: number | null;
  type: string;
  text: string;
  error: string | null;
}

// Injected into the page: no imports and no outer variables.
export function readLocation(): string {
  return location.href;
}

// Injected into the page: no imports and no outer variables.
export async function fetchSiteFiles(urls: string[], maxBytes: number): Promise<FetchedFile[]> {
  // Read in chunks and stopped past the limit, so that a gzip bomb never fills the memory.
  const readLimited = async (
    stream: ReadableStream<Uint8Array<ArrayBuffer>>,
  ): Promise<Blob | null> => {
    const reader = stream.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let size = 0;
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      size += chunk.value.byteLength;
      if (size > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(chunk.value);
    }
    return new Blob(chunks);
  };
  return Promise.all(
    urls.map(async (url) => {
      try {
        // Cookies are left out: robots.txt and sitemaps are public files.
        const response = await fetch(url, {
          credentials: 'omit',
          cache: 'no-store',
          signal: AbortSignal.timeout(15000),
        });
        const type = response.headers.get('content-type') ?? '';
        let blob = response.body ? await readLimited(response.body) : new Blob([]);
        const head = blob ? new Uint8Array(await blob.slice(0, 2).arrayBuffer()) : null;
        // A sitemap.xml.gz is often served as a raw gzip file, which fetch does not unpack.
        if (blob && head?.[0] === 0x1f && head[1] === 0x8b) {
          blob = await readLimited(blob.stream().pipeThrough(new DecompressionStream('gzip')));
        }
        if (!blob) {
          return {
            url,
            code: response.status,
            type,
            text: '',
            error: `File larger than ${maxBytes} bytes.`,
          };
        }
        return { url, code: response.status, type, text: await blob.text(), error: null };
      } catch (error) {
        return {
          url,
          code: null,
          type: '',
          text: '',
          error: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
        };
      }
    }),
  );
}
