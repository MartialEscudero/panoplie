import { useEffect, useState } from 'react';
import { errorMessage } from '@/utils/error-message';

export type ImageState =
  | { status: 'none' }
  | { status: 'loading' }
  | { status: 'error'; error: string }
  | {
      status: 'ready';
      width: number;
      height: number;
      bytes: { value: number } | { error: string };
    };

function dimensions(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('The browser could not load this image.'));
    image.src = url;
  });
}

async function weight(url: string): Promise<{ value: number } | { error: string }> {
  try {
    // Without cookies: the check must not act as the signed-in user on the image host.
    const response = await fetch(url, { cache: 'force-cache', credentials: 'omit' });
    if (!response.ok) {
      return { error: `HTTP ${response.status}` };
    }
    return { value: (await response.blob()).size };
  } catch (error: unknown) {
    return { error: errorMessage(error) };
  }
}

export async function loadImageInfo(url: string): Promise<ImageState> {
  // Social networks only fetch http and https images, and other schemes could reach local files.
  if (!/^https?:$/.test(new URL(url).protocol)) {
    return {
      status: 'error',
      error: 'Social networks only fetch images served over http or https.',
    };
  }
  try {
    const [size, bytes] = await Promise.all([dimensions(url), weight(url)]);
    return { status: 'ready', ...size, bytes };
  } catch (error: unknown) {
    return { status: 'error', error: errorMessage(error) };
  }
}

export function useImageInfo(url: string | null): ImageState {
  const [result, setResult] = useState<{ url: string; state: ImageState } | null>(null);

  useEffect(() => {
    if (url === null) {
      return;
    }
    let active = true;
    void loadImageInfo(url).then((state) => {
      if (active) {
        setResult({ url, state });
      }
    });
    return () => {
      active = false;
    };
  }, [url]);

  if (url === null) {
    return { status: 'none' };
  }
  return result?.url === url ? result.state : { status: 'loading' };
}
