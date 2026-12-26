import { storage } from 'wxt/utils/storage';
import { i18n } from '@/utils/i18n';

export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'pdf';

export const imageFormats: { id: ImageFormat; label: string; extension: string }[] = [
  { id: 'png', label: 'PNG', extension: 'png' },
  { id: 'jpeg', label: 'JPEG', extension: 'jpg' },
  { id: 'webp', label: 'WebP', extension: 'webp' },
  { id: 'pdf', label: 'PDF', extension: 'pdf' },
];

export interface ExportChoice {
  format: ImageFormat;
  quality: number;
}

// In percent. Not kept from one image to the next: a reduced image must always be a choice.
export const exportScales = ['100', '75', '50', '25'] as const;

export type ExportScale = (typeof exportScales)[number];

export const exportChoice = storage.defineItem<ExportChoice>('local:captureExport', {
  fallback: { format: 'png', quality: 85 },
});

export const defaultExportChoice = exportChoice.fallback;

export function findFormat(id: ImageFormat): (typeof imageFormats)[number] {
  const format = imageFormats.find((candidate) => candidate.id === id);
  if (format === undefined) {
    throw new Error(`Panoplie: unknown image format "${id}".`);
  }
  return format;
}

// The largest side each format can store.
const largestSides: Record<ImageFormat, number> = {
  png: Infinity,
  jpeg: 65_535,
  webp: 16_383,
  pdf: 65_535,
};

export async function encodeImage(
  canvas: HTMLCanvasElement,
  { format, quality }: ExportChoice,
): Promise<Blob> {
  const { label } = findFormat(format);
  if (Math.max(canvas.width, canvas.height) > largestSides[format]) {
    throw new Error(i18n.t('imageEditor.formatTooLarge', [label, String(largestSides[format])]));
  }
  if (format === 'pdf') {
    const image = await encodeImage(canvas, { format: 'jpeg', quality });
    const { imagePdf } = await import('./image-pdf');
    return imagePdf(image, canvas.width, canvas.height);
  }
  const type = `image/${format}`;
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, quality / 100),
  );
  // A browser that cannot write a format silently gives a PNG instead.
  if (blob === null || blob.type !== type) {
    throw new Error(i18n.t('imageEditor.formatUnsupported', [label]));
  }
  return blob;
}
