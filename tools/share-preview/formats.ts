import type { ImageInfo, SharePreview } from './share';

export const networks = [
  'facebook',
  'x',
  'linkedin',
  'bluesky',
  'whatsapp',
  'imessage',
  'telegram',
  'slack',
  'discord',
] as const;

export type Network = (typeof networks)[number];

export const formats = ['large', 'small', 'none'] as const;

export type Format = (typeof formats)[number];

export function hasFormat(network: Network, format: Format): boolean {
  return !(network === 'bluesky' && format === 'small');
}

function atLeast(image: ImageInfo | null, width: number, height: number): boolean {
  return image === null || (image.width >= width && image.height >= height);
}

// The size is null while the image loads or when it cannot be read: it is then taken as large enough.
export function naturalFormat(
  network: Network,
  preview: SharePreview,
  size: ImageInfo | null,
): Format {
  if (network === 'x') {
    const xSize = preview.x.image === preview.image ? size : null;
    if (preview.x.image === null || !atLeast(xSize, 144, 144)) {
      return 'none';
    }
    return preview.x.card === 'summary_large_image' && atLeast(xSize, 300, 157) ? 'large' : 'small';
  }
  if (network === 'imessage') {
    if (preview.image !== null && atLeast(size, 150, 150)) {
      return 'large';
    }
    return preview.touchIcon === null ? 'none' : 'small';
  }
  if (preview.image === null) {
    return 'none';
  }
  const ratio = size === null ? 1.91 : size.width / size.height;
  switch (network) {
    case 'facebook':
      if (!atLeast(size, 200, 200)) {
        return 'none';
      }
      return atLeast(size, 600, 315) ? 'large' : 'small';
    case 'linkedin':
      return 'small';
    case 'bluesky':
      return 'large';
    case 'whatsapp':
      return atLeast(size, 300, 0) && ratio <= 4 && (size?.bytes ?? 0) <= 600 * 1024
        ? 'large'
        : 'small';
    case 'telegram':
      return atLeast(size, 300, 0) && ratio > 1.2 ? 'large' : 'small';
    case 'slack':
      return preview.declaredCard === 'summary' ? 'small' : 'large';
    case 'discord':
      return preview.declaredCard === 'summary_large_image' ? 'large' : 'small';
  }
}
