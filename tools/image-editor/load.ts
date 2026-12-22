import { askBackground } from '@/utils/ask-background';
import {
  editorInputRequest,
  editorTileRequest,
  type CaptureRegion,
  type CaptureTile,
  type EditorInput,
} from '@/utils/editor-messages';
import { i18n } from '@/utils/i18n';
import { imageName } from '@/utils/image-names';
import { context2d, newCanvas } from './draw';
import { fitCanvas } from './canvas-size';
import { readDataUrl } from './read-data-url';

export interface EditedImage {
  name: string;
  canvas: HTMLCanvasElement;
  // Pixels of the image per CSS pixel: strokes and texts follow it.
  scale: number;
  notice: string | null;
}

async function decode(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.src = source;
  try {
    await image.decode();
  } catch {
    throw new Error(i18n.t('imageEditor.unreadable'));
  }
  if (image.naturalWidth === 0 || image.naturalHeight === 0) {
    throw new Error(i18n.t('imageEditor.unreadable'));
  }
  return image;
}

function imageCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = newCanvas(width, height);
  canvas.className = 'editor-stage__image';
  return canvas;
}

function reducedNotice(ratio: number): string | null {
  return ratio < 1
    ? i18n.t('imageEditor.reduced', [String(Math.max(1, Math.round(ratio * 100)))])
    : null;
}

function wideImageScale(width: number): number {
  return Math.max(1, width / 1200);
}

async function openSource(name: string, source: string): Promise<EditedImage> {
  const image = await decode(source);
  const { width, height, ratio } = fitCanvas(image.naturalWidth, image.naturalHeight);
  const canvas = imageCanvas(width, height);
  context2d(canvas).drawImage(image, 0, 0, width, height);
  return { name, canvas, scale: wideImageScale(width), notice: reducedNotice(ratio) };
}

async function openCapture(
  id: string,
  name: string,
  tileCount: number,
  region: CaptureRegion,
): Promise<EditedImage> {
  let canvas: HTMLCanvasElement | null = null;
  let density = 1;
  let ratio = 1;
  for (let index = 0; index < tileCount; index += 1) {
    const tile = await askBackground<CaptureTile>(editorTileRequest(id, index));
    const image = await decode(tile.source);
    if (canvas === null) {
      const captured = image.naturalWidth / region.viewportWidth;
      const size = fitCanvas(region.width * captured, region.height * captured);
      canvas = imageCanvas(size.width, size.height);
      ratio = size.ratio;
      density = captured * ratio;
    }
    context2d(canvas).drawImage(
      image,
      Math.round((tile.scrollX - region.x) * density),
      Math.round((tile.scrollY - region.y) * density),
      Math.round(image.naturalWidth * ratio),
      Math.round(image.naturalHeight * ratio),
    );
  }
  if (canvas === null) {
    throw new Error('The capture is empty.');
  }
  const notices = [region.cut ? i18n.t('imageEditor.cut') : null, reducedNotice(ratio)];
  return {
    name,
    canvas,
    scale: Math.max(1, density),
    notice: notices.filter((notice) => notice !== null).join(' ') || null,
  };
}

// fetch() refuses file:// addresses, while XMLHttpRequest reads them from an extension page.
function readLocalImage(url: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('GET', url);
    request.responseType = 'blob';
    request.onload = () => resolve(request.response as Blob);
    request.onerror = () => reject(new Error(i18n.t('imageEditor.localFile')));
    request.send();
  });
}

export async function openFile(file: Blob, name: string): Promise<EditedImage> {
  // Chrome forbids reading the pixels of some SVG images opened from a blob: address.
  if (file.type === 'image/svg+xml') {
    return openSource(imageName(name), await readDataUrl(file));
  }
  const url = URL.createObjectURL(file);
  try {
    return await openSource(imageName(name), url);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Null when nothing was sent to this tab: it was opened by hand, or reloaded after the image was read.
export async function readEditorInput(id: string): Promise<EditedImage | null> {
  const input = await askBackground<EditorInput | null>(editorInputRequest(id));
  if (input === null) {
    return null;
  }
  switch (input.kind) {
    case 'error':
      throw new Error(input.error);
    case 'capture':
      return openCapture(id, input.name, input.tileCount, input.region);
    case 'image':
      return input.source.startsWith('file:')
        ? openFile(await readLocalImage(input.source), input.name)
        : openSource(input.name, input.source);
  }
}
