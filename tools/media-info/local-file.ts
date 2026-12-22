import type { MediaKind, MetadataSummary } from './media';
import { outcome, readMetadata, type Outcome } from './read-metadata';

export interface LocalMediaRead {
  size: number;
  metadata: Outcome<MetadataSummary> | null;
}

// fetch() refuses file:// addresses everywhere, while XMLHttpRequest reads them from an extension page.
function readFile(url: string, sizeOnly: boolean): Promise<{ size: number; blob: Blob | null }> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', url);
    request.responseType = 'blob';
    if (sizeOnly) {
      request.onprogress = (event) => {
        if (event.lengthComputable) {
          request.abort();
          resolve({ size: event.total, blob: null });
        }
      };
    }
    request.onload = () => {
      const blob = request.response as Blob;
      resolve({ size: blob.size, blob });
    };
    request.onerror = () =>
      reject(
        new Error('The local file could not be read. Check that Panoplie may access file URLs.'),
      );
    request.send();
  });
}

export async function readLocalFile(url: string, kind: MediaKind): Promise<LocalMediaRead> {
  // A video can weigh gigabytes: its size is known as soon as the reading starts.
  const file = await readFile(url, kind !== 'image');
  if (file.blob === null || kind !== 'image') {
    return { size: file.size, metadata: null };
  }
  return { size: file.size, metadata: await outcome(file.blob.arrayBuffer().then(readMetadata)) };
}
