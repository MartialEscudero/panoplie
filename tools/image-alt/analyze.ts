import { fileName } from '../../utils/file-name';
import type { RawImage } from './collect';

export const imageStatuses = ['fail', 'warn', 'decorative', 'pass'] as const;
export type ImageStatus = (typeof imageStatuses)[number];

export type ImageIssue =
  | 'missing'
  | 'titleOnly'
  | 'emptyInControl'
  | 'unnamed'
  | 'fileName'
  | 'generic'
  | 'tooLong'
  | 'decorative'
  | 'ignored'
  | 'ok';

export interface AnalyzedImage extends RawImage {
  name: string;
  status: ImageStatus;
  issue: ImageIssue;
}

const maxLength = 150;
const genericNames = new Set([
  'image',
  'img',
  'photo',
  'picture',
  'pic',
  'graphic',
  'icon',
  'icône',
  'icone',
  'illustration',
  'visuel',
  'logo',
  'banner',
  'bannière',
  'placeholder',
]);

function judge(image: RawImage, name: string): { status: ImageStatus; issue: ImageIssue } {
  if (image.ignored) {
    return { status: 'decorative', issue: 'ignored' };
  }
  const isControl = image.kind === 'input' || image.kind === 'area';
  if (name === '') {
    if (image.kind === 'svg' || image.kind === 'role') {
      if (image.inControl && image.controlText === '') {
        return { status: 'fail', issue: 'emptyInControl' };
      }
      return image.inControl
        ? { status: 'decorative', issue: 'decorative' }
        : { status: 'warn', issue: 'unnamed' };
    }
    if (image.alt === null) {
      return image.title
        ? { status: 'warn', issue: 'titleOnly' }
        : { status: 'fail', issue: 'missing' };
    }
    if (isControl || (image.inControl && image.controlText === '')) {
      return { status: 'fail', issue: 'emptyInControl' };
    }
    return { status: 'decorative', issue: 'decorative' };
  }
  const lower = name.toLowerCase();
  if (
    /\.(png|jpe?g|gif|svg|webp|avif|bmp|ico)$/i.test(name) ||
    (image.src && lower === fileName(image.src).toLowerCase())
  ) {
    return { status: 'warn', issue: 'fileName' };
  }
  if (genericNames.has(lower)) {
    return { status: 'warn', issue: 'generic' };
  }
  if (name.length > maxLength) {
    return { status: 'warn', issue: 'tooLong' };
  }
  return { status: 'pass', issue: 'ok' };
}

export function countImages(images: AnalyzedImage[]): Record<ImageStatus, number> {
  const counts = { fail: 0, warn: 0, decorative: 0, pass: 0 };
  images.forEach((image) => (counts[image.status] += 1));
  return counts;
}

export function analyzeImages(raw: RawImage[]): AnalyzedImage[] {
  return raw.map((image) => {
    const name = image.label || (image.alt ?? '').trim();
    return { ...image, name, ...judge(image, name) };
  });
}
